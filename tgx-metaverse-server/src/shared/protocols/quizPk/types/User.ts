export interface User {
    id: number;
    username: string;
    score: number;
    winStreak: number;
    level: number;
    createdAt: Date;
}

export interface UserCreateReq {
    username: string;
    password: string;
}

export interface UserCreateRes {
    success: boolean;
    user?: User;
    error?: string;
}

export interface UserLoginReq {
    username: string;
    password: string;
}

export interface UserLoginRes {
    success: boolean;
    token?: string;
    user?: User;
    error?: string;
}

export interface UserUpdateReq {
    userId: number;
    score?: number;
    winStreak?: number;
    level?: number;
}

export interface UserUpdateRes {
    success: boolean;
    user?: User;
    error?: string;
}
