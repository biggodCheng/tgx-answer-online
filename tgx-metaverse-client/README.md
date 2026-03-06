frontend
===

## 启动

- 需要 Cocos Creator 3.4.2 以上版本
- 先 `npm install`，再打开 Cocos Creator
- 如果 `npm install` 之后打开 Cocos 依然报错，尝试大清理重启：
    - 关闭 Cocos Creator
    - 删除 `library` `temp` 目录
    - 重启 Cocos Creator



## 项目架构分析

# 项目概述

这是一个基于 Cocos Creator 3.8.0 开发的多人在线元宇宙项目，使用 TypeScript 编写，采用 TSRPC 进行前后端通信。

# 目录结构

assets/
├── core_tgx/          # 核心框架层
├── module_basic/      # 基础业务模块
├── module_metaverse/  # 元宇宙业务模块
├── scripts/           # 全局配置和工具
├── start/             # 启动场景
└── index.ts           # 入口文件

## 核心架构详解

1️⃣ core_tgx - 核心框架层
位置：core_tgx/

# 子模块划分：
base/ - 基础管理器
    AudioMgr.ts - 音频管理
    InputMgr.ts - 输入管理
    ResourceMgr.ts - 资源管理
    ModuleContext.ts - 模块上下文
    ResolutionAutoFit.ts - 屏幕适配
easy_camera/ - 相机系统
    FreeCamera.ts - 自由相机
    FollowCamera2D.ts - 2D跟随相机
    ThirdPersonCamera.ts - 第三人称相机
    FPSCamera.ts - FPS相机

easy_controller/ - 控制器系统
    CharacterMovement.ts - 角色移动
    EasyController.ts - 简易控制器
    UI_Joystick.ts - 虚拟摇杆

easy_ui_framework/ - UI框架
    UIMgr.ts - UI管理器
    UIController.ts - UI控制器基类
    EventDispatcher.ts - 事件分发器
    alert/ - 弹窗组件
    waiting/ - 等待组件

2️⃣ module_basic - 基础业务模块
位置：module_basic/

场景：
    scene_login/LoginScene.ts - 登录场景

UI面板：
    ui_login/ - 登录界面
    ui_register/ - 注册界面
    ui_alert/ - 提示框
    ui_waiting/ - 加载等待
    ui_hud/ - HUD显示

工具脚本：
    FrontConfig.ts - 前端配置（服务器地址）
    UserMgr.ts - 用户管理
    NetUtil.ts - 网络工具
    UserLocalCache.ts - 本地缓存
shared/

这是指向服务器端的符号链接，实现前后端代码共享：
协议定义
类型定义
配置数据

3️⃣ module_metaverse - 元宇宙模块
位置：module_metaverse/

场景：
    scene_world/WorldScene.ts - 世界场景
    scene_create_role/CreateRoleScene.ts - 创建角色场景
预制体：
    prefabs/Player/Player.ts - 玩家角色
    prefabs/PlayerName/PlayerName.ts - 玩家名称显示
    levels/ - 各城市关卡
UI面板：
    ui_chat/ - 聊天系统
    ui_world_hud/ - 世界HUD
4️⃣ scripts - 全局脚本
位置：scripts/
    ModuleDef.ts - 模块定义（BASIC, METAVERSE）
    SceneDef.ts - 场景定义（START, LOGIN, CREATE_ROLE, WORLD）
    GameUILayers.ts - UI层级定义
5️⃣ start - 启动流程
    位置：start/Start.ts
负责：
初始化 UI 框架
预加载 Bundle 和资源
加载首场景

## 技术架构亮点

# 架构模式
1.模块化架构 - 通过 Bundle 拆分模块，按需加载
2.MVC 变体 - Scene作为Controller，Prefab作为View，Mgr作为Model
3.事件驱动 - 使用 EventDispatcher 和 AutoEventHandler 管理事件
4.前后端共享代码 - 通过符号链接共享协议和类型

# 通信机制
使用 TSRPC 进行类型安全的 WebSocket 通信
协议定义在 shared 文件夹，前后端共享
支持客户端主动请求和服务器推送消息

# UI框架特色
基于 UIController 的面板管理
支持层级管理
自动事件绑定和清理
预制体路径约定

## 新手入手指南
# 第一步：理解启动流程
从 Start.ts 开始，理解资源加载和场景切换

# 第二步：学习 UI 框架
1.阅读 UIController.ts
2.查看示例 UI：UILogin.ts

# 第三步：理解场景管理
1.阅读 SceneDef.ts
2.查看 LoginScene.ts

# 第四步：学习网络通信
1.查看 NetUtil.ts
2.阅读 WorldScene.ts 中的网络监听

# 第五步：理解角色控制
1.阅读 Player.ts
2.查看 CharacterMovement.ts

## 开发建议

# 添加新UI面板
1.继承 UIController
2.定义 Layout 类用于绑定节点
3.在对应模块下创建 prefab

# 添加新场景
1.在 SceneDef.ts 添加定义
2.创建场景脚本并挂载

# 添加新协议
1.在服务端 shared/protocols 中修改
2.前端会自动同步（符号链接）

# 调试技巧
服务器地址配置：FrontConfig.ts
启动场景配置：Start.ts

这个项目结构清晰，模块化良好，适合学习游戏开发和多人在线游戏架构。建议先从 UI 框架和场景管理入手，再逐步深入网络通信和角色控制。