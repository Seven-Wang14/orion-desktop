# 免责声明

**生效日期：2026-12-07　｜　适用于 Orion 桌面客户端与 Android 客户端**

使用本软件即表示你已阅读并同意以下内容。

## 一、这不是任何 AI 公司的产品

Orion 由个人独立开发，只负责把你自行填写的接口地址与 API Key 连接起来，或者在本机加载你自己下载的模型文件。

Orion 与深度求索（DeepSeek）、OpenAI、Anthropic、Google、阿里、月之暗面、智谱等**任何 AI 厂商**，以及它们在中国境内外的**子公司、关联公司、合资公司与代理商**，均不存在隶属、代理、授权、赞助或合作关系，也不代表其中任何一方的立场、观点或官方口径。

界面与文档中出现的第三方名称、模型标识，只用于说明你调用了哪一家的接口或模型。相关商标、名称与标识权利归各自权利人所有。

## 二、接口、费用与可用性

- 接口地址可自行修改。只要对方兼容 OpenAI 的 `/chat/completions` 协议即可使用；能否连通、返回什么内容，由你选择的服务商决定，作者不做可用性承诺。
- API Key 仅保存在本机的 `%APPDATA%\Orion`（桌面端）或应用私有存储（Android 端），不上传，也不经过作者的任何服务器。
- 云端模型的费用由你与对应服务商结算，作者不代收、不转售、不提供额度。
- 余额、token 数与花费均为按接口返回值换算的估算，**以服务商账单为准**。
- 本地模型在你自己电脑上运行，不联网、不计费；输出质量取决于你下载的模型文件本身。

## 三、数据处理

- 对话记录、工作任务与设置项默认保存在本机，卸载默认不删除。
- 你发送的文字、图片与文件会提交给你配置的服务商处理，请遵守该服务商的条款与隐私政策。
- 附件识别、语音识别、语音合成会把对应内容上传给接口方。涉密、敏感或个人隐私内容请勿提交。

## 四、本机操作与风险

「工作任务」可在本机执行命令、修改文件、截屏、操作鼠标与键盘，属于高风险功能。

- 默认只开放工作区写入与安全命令；越权读写与危险命令（关机、格式化、批量删除、注册表删除等）会被主进程直接拒绝。
- 切换到「完全访问」后，模型可以执行任意 PowerShell 命令、读写工作区之外的文件、启动程序并操作桌面。由此产生的一切后果（数据被覆盖、软件被卸载、系统设置被修改等）**由使用者自行承担**。
- 执行前请确认任务描述准确；涉及删除、移动、覆盖的操作，先让任务做只读探查，核对路径后再授权写入。
- 不要把 API Key、密码、证件号等敏感信息写进交给任务的命令或文件里。

## 五、免责

本软件按现状（AS IS）提供，不附带任何明示或暗示的担保，包括但不限于适销性、特定用途适用性、不侵权与无错误。作者不保证模型输出的准确性、完整性或可用性，也不保证软件不间断、无缺陷或与任何特定服务兼容。

因接口变更、网络故障、余额不足、内容违规、模型幻觉或第三方服务中断所导致的任何直接或间接损失，由使用者自行承担。使用前请自行评估所在地区的法律与合规要求。

## 六、变更

功能或条款的调整会在客户端的「更新说明」中注明；继续使用即视为接受更新后的条款。

---

## English

**Effective 2026-12-07. Applies to the Orion desktop and Android clients.**

Orion is an independent, personally developed client. It only connects the endpoint and API key you provide, or runs a model file you downloaded locally.

**It has no affiliation, agency, authorization, sponsorship or partnership with DeepSeek, OpenAI, Anthropic, Google, Alibaba, Moonshot, Zhipu, or any of their subsidiaries, affiliates or resellers anywhere in the world**, and does not represent the position of any of them. Third-party names shown in the interface describe the model you are calling; all trademarks remain with their owners.

The software is provided **as is**, without warranty of any kind, express or implied. You are responsible for API costs, for the commands and file operations you authorize, and for complying with the laws of your jurisdiction. API keys are stored locally only and are never transmitted to the author.

Continued use after a change to these terms constitutes acceptance.