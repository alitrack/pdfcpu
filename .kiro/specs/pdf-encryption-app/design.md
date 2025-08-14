# Design Document

## Overview

这是一个基于 pdfcpu-wasm 的纯前端 PDF 加密解密应用的技术设计文档。应用将使用现代 Web 技术栈，通过 WebAssembly 在浏览器中直接处理 PDF 文件，确保用户数据的隐私和安全。

pdfcpu-wasm 是 pdfcpu 的 WebAssembly 版本，提供了完整的 PDF 处理功能，包括加密、解密、合并、分割等操作。我们将主要使用其加密和解密功能。

## Architecture

### 整体架构

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   用户界面层     │    │    业务逻辑层     │    │   WASM 处理层   │
│  (HTML/CSS/JS)  │◄──►│  (JavaScript)    │◄──►│  (pdfcpu-wasm)  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
        │                       │                       │
        ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   文件上传组件   │    │   状态管理器     │    │   PDF 处理引擎   │
│   密码输入组件   │    │   错误处理器     │    │   内存管理器     │
│   进度显示组件   │    │   文件管理器     │    │   安全清理器     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### 技术栈选择

- **前端框架**: 原生 JavaScript (ES6+) + HTML5 + CSS3
- **PDF 处理**: pdfcpu-wasm
- **文件处理**: File API, FileReader API
- **UI 组件**: 自定义组件，无外部 UI 框架依赖
- **构建工具**: Vite (用于开发和构建)
- **包管理**: npm

## Components and Interfaces

### 1. 应用主控制器 (AppController)

```javascript
class AppController {
  constructor()
  async initializePdfcpu()
  handleFileUpload(file)
  handleEncryption(file, password)
  handleDecryption(file, password)
  cleanup()
}
```

**职责**:
- 初始化 pdfcpu-wasm
- 协调各组件间的交互
- 管理应用状态

### 2. 文件上传组件 (FileUploadComponent)

```javascript
class FileUploadComponent {
  constructor(container, onFileSelect)
  setupDragAndDrop()
  setupFileInput()
  validateFile(file)
  displayFileInfo(file)
  reset()
}
```

**职责**:
- 处理文件拖拽和选择
- 验证文件类型和大小
- 显示文件信息

### 3. 密码输入组件 (PwdInputComponent)

```javascript
class PwdInputComponent {
  constructor(container, onPasswordSubmit)
  show(mode) // 'encrypt' or 'decrypt'
  hide()
  validatePassword(password)
  getPasswordStrength(password)
  reset()
}
```

**职责**:
- 提供密码输入界面
- 验证密码强度
- 处理密码提交

### 4. 进度显示组件 (ProgressComponent)

```javascript
class ProgressComponent {
  constructor(container)
  show(message)
  updateProgress(percentage)
  hide()
  showError(message)
  showSuccess(message)
}
```

**职责**:
- 显示操作进度
- 显示成功/错误状态
- 提供用户反馈

### 5. PDF 处理服务 (PdfProcessingService)

```javascript
class PdfProcessingService {
  constructor()
  async initialize()
  async encryptPdf(fileBuffer, password)
  async decryptPdf(fileBuffer, password)
  cleanup()
}
```

**职责**:
- 封装 pdfcpu-wasm 操作
- 处理 PDF 加密解密
- 管理 WASM 内存

### 6. 文件管理器 (FileManager)

```javascript
class FileManager {
  constructor()
  readFile(file)
  downloadFile(buffer, filename)
  validatePdfFile(buffer)
  cleanup()
}
```

**职责**:
- 文件读取和下载
- 文件格式验证
- 内存清理

## Data Models

### 1. 应用状态 (AppState)

```javascript
const AppState = {
  currentFile: null,        // File object
  currentFileBuffer: null,  // ArrayBuffer
  isProcessing: false,      // boolean
  currentOperation: null,   // 'encrypt' | 'decrypt' | null
  error: null,             // Error object or null
  pdfcpuReady: false       // boolean
}
```

### 2. 文件信息 (FileInfo)

```javascript
const FileInfo = {
  name: '',          // string
  size: 0,           // number (bytes)
  type: '',          // string (MIME type)
  lastModified: 0,   // number (timestamp)
  isEncrypted: false // boolean (检测结果)
}
```

### 3. 操作结果 (OperationResult)

```javascript
const OperationResult = {
  success: false,        // boolean
  data: null,           // ArrayBuffer (处理后的文件)
  error: null,          // string (错误信息)
  originalFilename: '', // string
  operation: ''         // 'encrypt' | 'decrypt'
}
```

## Error Handling

### 错误类型定义

```javascript
const ErrorTypes = {
  FILE_INVALID: 'FILE_INVALID',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  PASSWORD_REQUIRED: 'PASSWORD_REQUIRED',
  PASSWORD_INCORRECT: 'PASSWORD_INCORRECT',
  ENCRYPTION_FAILED: 'ENCRYPTION_FAILED',
  DECRYPTION_FAILED: 'DECRYPTION_FAILED',
  WASM_INIT_FAILED: 'WASM_INIT_FAILED',
  BROWSER_NOT_SUPPORTED: 'BROWSER_NOT_SUPPORTED'
}
```

### 错误处理策略

1. **用户友好的错误信息**: 将技术错误转换为用户可理解的提示
2. **错误恢复**: 提供重试机制和状态重置
3. **错误日志**: 在控制台记录详细错误信息用于调试
4. **优雅降级**: 在不支持的浏览器中显示兼容性提示

### 错误处理流程

```javascript
class ErrorHandler {
  static handle(error, context) {
    // 记录错误
    console.error(`Error in ${context}:`, error)
    
    // 转换为用户友好的消息
    const userMessage = this.getUserMessage(error)
    
    // 显示错误提示
    this.showErrorToUser(userMessage)
    
    // 清理状态
    this.cleanup()
  }
}
```

## Testing Strategy

### 1. 单元测试

**测试框架**: Jest + jsdom

**测试覆盖范围**:
- 文件验证逻辑
- 密码强度验证
- 错误处理函数
- 状态管理逻辑

**示例测试用例**:
```javascript
describe('FileManager', () => {
  test('should validate PDF files correctly', () => {
    // 测试 PDF 文件验证
  })
  
  test('should reject non-PDF files', () => {
    // 测试非 PDF 文件拒绝
  })
})
```

### 2. 集成测试

**测试范围**:
- pdfcpu-wasm 初始化
- 文件上传流程
- 加密解密流程
- 错误处理流程

**测试环境**: 
- Chrome/Firefox/Safari 的最新版本
- 使用真实的 PDF 文件进行测试

### 3. 端到端测试

**测试工具**: Playwright

**测试场景**:
- 完整的加密流程
- 完整的解密流程
- 错误场景处理
- 浏览器兼容性

### 4. 性能测试

**测试指标**:
- 文件处理速度
- 内存使用情况
- WASM 加载时间
- 大文件处理能力

**测试方法**:
- 使用不同大小的 PDF 文件
- 监控内存使用和处理时间
- 测试并发操作的稳定性

## Security Considerations

### 1. 客户端安全

- **内存清理**: 处理完成后立即清理敏感数据
- **密码处理**: 密码不存储在内存中超过必要时间
- **文件隔离**: 每次操作后清理文件缓存

### 2. 数据隐私

- **本地处理**: 所有操作在浏览器本地完成
- **无网络传输**: 文件数据不会发送到服务器
- **临时存储**: 不使用 localStorage 或 sessionStorage 存储敏感数据

### 3. 输入验证

- **文件类型检查**: 严格验证上传文件格式
- **文件大小限制**: 防止过大文件导致浏览器崩溃
- **密码验证**: 提供密码强度建议

## Performance Optimization

### 1. WASM 优化

- **延迟加载**: 仅在需要时加载 pdfcpu-wasm
- **内存管理**: 及时释放 WASM 内存
- **缓存策略**: 缓存 WASM 模块避免重复加载

### 2. 文件处理优化

- **流式处理**: 对大文件使用流式读取
- **进度反馈**: 提供实时处理进度
- **错误快速失败**: 尽早检测和报告错误

### 3. UI 优化

- **响应式设计**: 适配不同屏幕尺寸
- **加载状态**: 清晰的加载和处理状态指示
- **用户体验**: 流畅的交互动画和反馈