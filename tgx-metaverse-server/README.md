# TSRPC Server

## 介绍

这是一个基于 TSRPC 框架的分布式元宇宙游戏服务器，采用双服务器架构设计。

# 核心架构
双服务器设计

服务器	类型	职责
MasterServer	HTTP	主管服务器：登录、注册、匹配、用户管理
WorldServer	WebSocket	世界服务器：玩家同步、子世界管理、游戏逻辑
# 架构特点：

一对多关系：1个 MasterServer ↔ 多个 WorldServer
服务器间保持长连接 RPC 通信
支持横向扩展（通过 PM2 部署多个 WorldServer）

# 文件结构

src/
├── MasterServer/          # 主服务器
│   ├── MasterServer.ts    # 核心逻辑
│   ├── UserDB.ts          # 用户数据库
│   └── api/               # API 实现
│       ├── ApiLogin.ts
│       ├── ApiRegister.ts
│       ├── ApiCreateRole.ts
│       ├── ApiStartMatch.ts  # 匹配系统
│       └── admin/         # 管理员 API
├── WorldServer/           # 世界服务器
│   ├── WorldServer.ts     # 核心逻辑
│   ├── models/
│   │   └── SubWorld.ts    # 子世界管理
│   └── api/               # API 实现
│       ├── ApiJoinSubWorld.ts
│       ├── ApiSendChat.ts
│       └── admin/
└── shared/                # 前后端共享协议
    ├── protocols/         # RPC 协议定义
    │   ├── masterServer/
    │   └── worldServer/
    └── types/             # 类型定义

## 主要功能模块

1. 用户系统

注册 (PtlRegister.ts)
登录 (PtlLogin.ts) - 返回 token、uid、角色信息
创建角色 (PtlCreateRole.ts)
数据存储：JSON 文件 (user_db.json)

2. 匹配系统

玩家排队匹配 (PtlStartMatch.ts)
匹配逻辑：优先匹配人数多的子世界
自动创建子世界（代码中已预留）

3. 子世界系统

子世界列表 (PtlListSubWorlds.ts)
进入子世界 (PtlEnterSubWorld.ts)
加入子世界 (PtlJoinSubWorld.ts)
退出子世界 (PtlExitSubWorld.ts)
自动清理闲置子世界（超过10秒无玩家）

4. 实时通信

聊天系统 (PtlSendChat.ts)
玩家状态同步 (每100ms 广播)
消息类型：
    MsgUserJoin - 用户加入通知
    MsgUserExit - 用户退出通知
    MsgUserStates - 用户状态同步
    MsgChat - 聊天消息
    启动方式
    开发模式

# 安装依赖
npm install

# 启动 MasterServer (端口 3200)
npm run dev:master

# 启动 WorldServer (端口 3201)
npm run dev:world

# 启动第二个 WorldServer 测试分布式 (端口 3202)
npm run dev:world2
生产模式

# 构建
npm run build

# 使用 PM2 启动（需先安装 pm2）
pm2 start ecosystem.config.js

## Docker 部署
✅ 支持 Docker 部署，项目已包含 Dockerfile

部署步骤

# Dockerfile 内容概览
FROM node
WORKDIR /src
RUN npm i && npm run build
WORKDIR /app
EXPOSE 3000
Docker 部署命令

# 构建镜像
docker build -t tgx-metaverse-server .

# 运行 MasterServer
docker run -d -p 3200:3000 -e PORT=3200 --name master-server tgx-metaverse-server

# 运行 WorldServer
docker run -d -p 3201:3000 -e PORT=3201 -e MASTER_SERVER_URL=http://master-server:3200 --name world-server-1 tgx-metaverse-server
建议：使用 Docker Compose 管理多服务器部署。

## 如何开发功能

1. 添加新的 API 接口
在 src/shared/protocols/masterServer/ 或 worldServer/ 下创建协议文件：


// src/shared/protocols/masterServer/PtlYourApi.ts
export interface ReqYourApi {
    // 请求参数
}

export interface ResYourApi {
    // 响应数据
}
运行 npm run proto 自动生成协议，然后在 src/MasterServer/api/ 或 src/WorldServer/api/ 实现逻辑：


// src/MasterServer/api/ApiYourApi.ts
import { Call } from 'tsrpc';
import { ServiceType } from '../../shared/protocols/serviceProto_masterServer';

export async function ApiYourApi(call: Call<ReqYourApi, ResYourApi, ServiceType>) {
    // 业务逻辑
    call.succ({});
}

2. 添加消息类型

// src/shared/protocols/worldServer/s2cMsg/MsgYourMsg.ts
export interface MsgYourMsg {
    // 消息内容
}

3. 修改配置
编辑 src/models/BackConfig.ts：


export const BackConfig = {
    adminToken: 'AAABBBCCC',  // 修改为你的管理员令牌
    worldServer: {
        intervalSendState: 3000,
        maxSubWorldUserNum: 10  // 每个子世界最大人数
    },
    masterServer: {
        intervalMatch: 3000  // 匹配间隔
    }
}

4. 开发流程

# 1. 修改协议或代码后，TSRPC 会自动：
#    - 重新生成协议 (npm run proto)
#    - 同步共享代码到客户端 (npm run sync)
#    - 自动创建 API 模板 (npm run api)

# 2. 开发模式会自动监听文件变化并重启服务器
npm run dev:master

## 关键技术点
技术	用途
TSRPC	TypeScript RPC 框架，支持 HTTP/WebSocket
PM2	进程管理，生产环境部署
UUID	生成唯一用户ID
Chalk	终端日志着色

## 注意事项

1.安全性：

生产环境需修改 adminToken
密码使用 SHA1+盐值加密
建议升级到更强的加密算法

2.数据库：

当前使用 JSON 文件存储，仅适合开发/小规模
生产环境建议替换为 MongoDB/PostgreSQL

3.扩展性：

已支持多 WorldServer 横向扩展
子世界自动负载均衡