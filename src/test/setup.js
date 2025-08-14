// Jest 测试环境设置文件

// 模拟浏览器 API
global.File = class File {
  constructor(parts, filename, properties) {
    this.parts = parts
    this.name = filename
    this.size = parts.reduce((acc, part) => acc + (part.length || 0), 0)
    this.type = properties?.type || ''
    this.lastModified = properties?.lastModified || Date.now()
  }
}

global.FileReader = class FileReader {
  constructor() {
    this.readyState = 0
    this.result = null
    this.error = null
  }

  readAsArrayBuffer(file) {
    setTimeout(() => {
      this.readyState = 2
      this.result = new ArrayBuffer(file.size)
      if (this.onload) this.onload({ target: this })
    }, 0)
  }

  readAsText(file) {
    setTimeout(() => {
      this.readyState = 2
      this.result = 'mock file content'
      if (this.onload) this.onload({ target: this })
    }, 0)
  }
}

global.Blob = class Blob {
  constructor(parts, options) {
    this.parts = parts
    this.size = parts.reduce((acc, part) => acc + (part.length || 0), 0)
    this.type = options?.type || ''
  }
}

// 模拟 WebAssembly
global.WebAssembly = {
  instantiate: jest.fn(),
  compile: jest.fn()
}

// 模拟 URL.createObjectURL
global.URL = {
  createObjectURL: jest.fn(() => 'mock-url'),
  revokeObjectURL: jest.fn()
}

// 模拟 console 方法以避免测试输出混乱
global.console = {
  ...console,
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn()
}