# C60 Studio · 磁带设计器

**[在线使用](https://c60-studio.iwebsite.workers.dev/)** · [收藏展厅](https://c60-studio.iwebsite.workers.dev/editions) · [English](README.md) · [素材许可](LICENSE-ASSETS.md) · [设计文件格式](docs/design-format.md)

一个完全在浏览器运行的 1:1 Compact Cassette 设计工作室。它不只是模型查看器：支持 138 个零件、26 项 PBR 表面参数、12 种材质预设、六款原创收藏设计、分解与单件检视、独立 A/B 贴纸绘制、作品库、撤销重做、JSON 与 GLB 导出。

![母模型](C60_Hero.png)

## 使用

克隆仓库后，在项目目录运行：

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

访问 http://127.0.0.1:8000/ ，或打开 editions.html 参观六款收藏磁带。所有操作在浏览器中完成；没有账号、后端或追踪。自定义贴图不会上传，除非你自行分享导出的文件。

## 开发与构建

Node.js 20 以上，无需安装任何 npm 依赖：

```sh
npm test
npm run build
```

静态网站输出至 dist/，可部署到 Cloudflare Workers Static Assets 或其他静态托管。Blender 参数化重建与贴纸源文件说明见英文 README。

## 模型说明

实际尺寸 100.4 × 63.8 × 12.1 mm。模型根据工程资料制作，部分结构为有依据的推定，并非通过真实制造检具验证的 CAD 文件。参考资料见 docs/references.md，标准 PDF 不随仓库分发。

v0.1 是首个预览版。桌面 Chromium 已测试，移动端及其他浏览器的实际设备兼容性仍欢迎社区帮忙验证。建议及时导出 JSON 备份。

- 代码：MIT。
- 原创模型与内置艺术素材、预设：CC BY 4.0（署名 Lirt1218 / C60 Studio）。用户导入图片不受本项目许可授权。
