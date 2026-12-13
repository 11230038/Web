# Frontend

前端基于 Vue 3 + Vite，负责登录、总览、项目管理、任务管理、进度跟踪、总结中心、成员列表、日志管理与个人信息。

## 常用命令

```bash
npm install
npm run dev
npm run build
```

## 关键目录

- `src/components/workspace/pages/`：8 个业务页面
- `src/components/workspace/`：弹窗、分页、提示、侧边导航
- `src/composables/useWorkspaceApp.js`：全局业务状态与交互逻辑
- `src/constants/workspace.js`：菜单与角色常量
- `src/utils/workspace.js`：表单空对象与展示格式化

更完整的项目说明见根目录 [README.md](../README.md)。
