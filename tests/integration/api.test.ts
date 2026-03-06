/**
 * Integration Tests for API Endpoints
 * Tests authentication, game flow, and real-time updates
 */

import { expect } from 'chai';
import request from 'supertest';
import { createServer, closeServer } from '../helpers/server';
import { TestClient } from '../helpers/client';

describe('API Integration Tests', () => {
    let server: any;
    let client1: TestClient;
    let client2: TestClient;

    before(async () => {
        server = await createServer();
        client1 = new TestClient(server.url);
        client2 = new TestClient(server.url);
    });

    after(async () => {
        await client1.disconnect();
        await client2.disconnect();
        await closeServer(server);
    });

    describe('Authentication Flow', () => {
        it('should register a new user', async () => {
            const response = await request(server)
                .post('/api/register')
                .send({
                    username: 'testuser',
                    password: 'SecurePass123!',
                    email: 'test@example.com'
                });

            expect(response.status).to.equal(201);
            expect(response.body).to.have.property('userId');
            expect(response.body).to.have.property('token');
        });

        it('should login with valid credentials', async () => {
            const response = await request(server)
                .post('/api/login')
                .send({
                    username: 'testuser',
                    password: 'SecurePass123!'
                });

            expect(response.status).to.equal(200);
            expect(response.body).to.have.property('token');
        });

        it('should reject login with invalid credentials', async () => {
            const response = await request(server)
                .post('/api/login')
                .send({
                    username: 'testuser',
                    password: 'WrongPassword'
                });

            expect(response.status).to.equal(401);
        });

        it('should validate token on protected endpoints', async () => {
            const loginResponse = await request(server)
                .post('/api/login')
                .send({
                    username: 'testuser',
                    password: 'SecurePass123!'
                });

            const token = loginResponse.body.token;

            const response = await request(server)
                .get('/api/user/profile')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).to.equal(200);
            expect(response.body).to.have.property('username', 'testuser');
        });
    });

    describe('Game Match Lifecycle', () => {
        let user1Token: string;
        let user2Token: string;
        let roomId: string;

        before(async () => {
            // Login both users
            const login1 = await request(server)
                .post('/api/login')
                .send({ username: 'testuser', password: 'SecurePass123!' });
            user1Token = login1.body.token;

            const login2 = await request(server)
                .post('/api/login')
                .send({ username: 'testuser2', password: 'SecurePass123!' });
            user2Token = login2.body.token;
        });

        it('should start match matching', async () => {
            const response = await request(server)
                .post('/api/match/start')
                .set('Authorization', `Bearer ${user1Token}`)
                .send({ mode: '1v1', difficulty: 'medium' });

            expect(response.status).to.equal(200);
            expect(response.body).to.have.property('matchId');
        });

        it('should connect players to match', async () => {
            await client1.connect(user1Token);
            await client2.connect(user2Token);

            // Wait for match to be found
            const match = await client1.waitFor('match_found', 5000);

            expect(match).to.exist;
            expect(match.roomId).to.exist;
            roomId = match.roomId;
        });

        it('should synchronize game state', async () => {
            const state1 = await client1.getGameState(roomId);
            const state2 = await client2.getGameState(roomId);

            expect(state1.questionIndex).to.equal(state2.questionIndex);
            expect(state1.players).to.have.lengthOf(2);
        });

        it('should handle player answers in real-time', async () => {
            const answerPromise = client2.waitFor('opponent_answered', 3000);

            await client1.submitAnswer({
                roomId,
                questionId: 'q1',
                answerIndex: 1,
                answerTime: 3000
            });

            const opponentAnswer = await answerPromise;
            expect(opponentAnswer).to.exist;
            expect(opponentAnswer.answerTime).to.exist;
        });

        it('should declare winner and update scores', async () => {
            // Submit final answers
            await client1.submitAnswer({
                roomId,
                questionId: 'q2',
                answerIndex: 1,
                answerTime: 4000
            });

            await client2.submitAnswer({
                roomId,
                questionId: 'q2',
                answerIndex: 2,
                answerTime: 5000
            });

            // Wait for battle end
            const result = await client1.waitFor('battle_ended', 5000);

            expect(result).to.exist;
            expect(result.winnerId).to.exist;
            expect(result.players).to.have.lengthOf(2);
        });
    });

    describe('Purchase Transactions', () => {
        let userToken: string;

        before(async () => {
            const login = await request(server)
                .post('/api/login')
                .send({ username: 'testuser', password: 'SecurePass123!' });
            userToken = login.body.token;
        });

        it('should get user balance', async () => {
            const response = await request(server)
                .get('/api/shop/balance')
                .set('Authorization', `Bearer ${userToken}`);

            expect(response.status).to.equal(200);
            expect(response.body).to.have.property('coins');
            expect(response.body).to.have.property('gems');
        });

        it('should list available items', async () => {
            const response = await request(server)
                .get('/api/shop/items')
                .set('Authorization', `Bearer ${userToken}`);

            expect(response.status).to.equal(200);
            expect(response.body).to.be.an('array');
        });

        it('should process purchase successfully', async () => {
            const response = await request(server)
                .post('/api/shop/purchase')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    itemId: 'item_double_points',
                    quantity: 1,
                    currency: 'gems'
                });

            expect(response.status).to.equal(200);
            expect(response.body).to.have.property('transactionId');
            expect(response.body).to.have.property('remainingBalance');
        });

        it('should reject purchase with insufficient balance', async () => {
            const response = await request(server)
                .post('/api/shop/purchase')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    itemId: 'item_premium_avatar',
                    quantity: 1000,
                    currency: 'gems'
                });

            expect(response.status).to.equal(400);
            expect(response.body.error).to.include('insufficient');
        });
    });

    describe('Real-time Updates', () => {
        it('should broadcast leaderboard updates', async () => {
            await client1.connect();
            const updatePromise = client1.waitFor('leaderboard_updated', 5000);

            // Trigger leaderboard update
            await request(server)
                .post('/api/match/complete')
                .send({ winner: 'player1', score: 100 });

            const update = await updatePromise;
            expect(update).to.exist;
            expect(update.rankings).to.be.an('array');
        });

        it('should handle disconnection gracefully', async () => {
            await client1.connect();

            // Force disconnect
            await client1.disconnect();

            // Verify other clients are notified
            const notification = await client2.waitFor('player_disconnected', 3000);
            expect(notification).to.exist;
            expect(notification.playerId).to.equal('client1');
        });
    });

    describe('Error Handling', () => {
        it('should return 404 for non-existent endpoints', async () => {
            const response = await request(server)
                .get('/api/nonexistent');

            expect(response.status).to.equal(404);
        });

        it('should return 401 for unauthorized requests', async () => {
            const response = await request(server)
                .get('/api/user/profile');

            expect(response.status).to.equal(401);
        });

        it('should handle invalid request data', async () => {
            const response = await request(server)
                .post('/api/match/start')
                .send({ invalid: 'data' });

            expect(response.status).to.equal(400);
        });

        it('should handle server errors gracefully', async () => {
            // Mock an error scenario
            const response = await request(server)
                .post('/api/test/error')
                .send();

            expect(response.status).to.equal(500);
            expect(response.body).to.have.property('error');
        });
    });
});
