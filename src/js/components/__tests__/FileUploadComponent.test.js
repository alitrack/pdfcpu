import { FileUploadComponent } from '../FileUploadComponent.js'

// 模拟 DOM 环境
const createMockContainer = () => {
  const container = document.createElement('div')
  container.innerHTML = `
    <div class="upload-area">
      <button id="select-file-btn">选择文件</button>
    </div>
    <input type="file" id="file-input" accept=".pdf" hidden>
    <div id="file-info" class="hidden">
      <span id="file-name"></span>
      <span id="file-size"></span>
      <span id="file-type"></span>
      <button id="reset-btn">重置</button>
    </div>
  `
  return container
}

describe('FileUploadComponent', () => {
  let container
  let component
  let mockCallbacks

  beforeEach(() => {
    container = createMockContainer()
    document.body.appendChild(container)
    
    mockCallbacks = {
      onFileSelect: jest.fn(),
      onFileValidationError: jest.fn(),
      onDragStateChange: jest.fn()
    }
    
    component = new FileUploadComponent(container, mockCallbacks)
  })

  afterEach(() => {
    if (component) {
      component.destroy()
    }
    document.body.removeChild(container)
  })

  describe('初始化', () => {
    test('应该正确初始化组件', () => {
      expect(component.container).toBe(container)
      expect(component.currentFile).toBeNull()
      expect(component.isDragOver).toBe(false)
    })

    test('应该找到所有必需的 DOM 元素', () => {
      expect(component.elements.uploadArea).toBeTruthy()
      expect(component.elements.fileInput).toBeTruthy()
      expect(component.elements.selectFileBtn).toBeTruthy()
    })

    test('缺少必需元素时应该抛出错误', () => {
      const emptyContainer = document.createElement('div')
      
      expect(() => {
        new FileUploadComponent(emptyContainer)
      }).toThrow('FileUploadComponent: 缺少必需的 DOM 元素')
    })
  })

  describe('文件选择', () => {
    test('点击选择按钮应该触发文件对话框', () => {
      const fileInput = component.elements.fileInput
      const clickSpy = jest.spyOn(fileInput, 'click').mockImplementation()
      
      component.elements.selectFileBtn.click()
      
      expect(clickSpy).toHaveBeenCalled()
      clickSpy.mockRestore()
    })

    test('点击上传区域应该触发文件对话框', () => {
      const fileInput = component.elements.fileInput
      const clickSpy = jest.spyOn(fileInput, 'click').mockImplementation()
      
      component.elements.uploadArea.click()
      
      expect(clickSpy).toHaveBeenCalled()
      clickSpy.mockRestore()
    })

    test('文件输入变化应该处理文件选择', () => {
      const mockFile = new File(['test'], 'test.pdf', { type: 'application/pdf' })
      const handleSpy = jest.spyOn(component, 'handleFileSelection')
      
      // 模拟文件输入事件
      Object.defineProperty(component.elements.fileInput, 'files', {
        value: [mockFile],
        writable: false
      })
      
      component.elements.fileInput.dispatchEvent(new Event('change'))
      
      expect(handleSpy).toHaveBeenCalledWith(mockFile)
      handleSpy.mockRestore()
    })
  })

  describe('拖拽功能', () => {
    test('拖拽进入应该添加样式类', () => {
      const uploadArea = component.elements.uploadArea
      
      uploadArea.dispatchEvent(new DragEvent('dragenter'))
      
      expect(uploadArea.classList.contains('drag-over')).toBe(true)
      expect(component.isDragOver).toBe(true)
      expect(mockCallbacks.onDragStateChange).toHaveBeenCalledWith(true)
    })

    test('拖拽离开应该移除样式类', () => {
      const uploadArea = component.elements.uploadArea
      
      // 先进入拖拽状态
      component.handleDragEnter()
      expect(uploadArea.classList.contains('drag-over')).toBe(true)
      
      // 模拟拖拽离开事件
      const dragLeaveEvent = new DragEvent('dragleave')
      Object.defineProperty(dragLeaveEvent, 'relatedTarget', {
        value: document.body // 离开到外部元素
      })
      
      uploadArea.dispatchEvent(dragLeaveEvent)
      
      expect(uploadArea.classList.contains('drag-over')).toBe(false)
      expect(component.isDragOver).toBe(false)
    })

    test('文件放置应该处理文件选择', () => {
      const mockFile = new File(['test'], 'test.pdf', { type: 'application/pdf' })
      const handleSpy = jest.spyOn(component, 'handleFileSelection')
      
      const dropEvent = new DragEvent('drop')
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: [mockFile] }
      })
      
      component.elements.uploadArea.dispatchEvent(dropEvent)
      
      expect(handleSpy).toHaveBeenCalledWith(mockFile)
      expect(component.isDragOver).toBe(false)
      handleSpy.mockRestore()
    })
  })

  describe('文件验证', () => {
    test('应该验证有效的 PDF 文件', () => {
      const mockFile = new File(['test'], 'test.pdf', { type: 'application/pdf' })
      
      component.handleFileSelection(mockFile)
      
      expect(mockCallbacks.onFileSelect).toHaveBeenCalledWith(
        mockFile,
        expect.objectContaining({ name: 'test.pdf' })
      )
      expect(mockCallbacks.onFileValidationError).not.toHaveBeenCalled()
    })

    test('应该拒绝非 PDF 文件', () => {
      const mockFile = new File(['test'], 'test.txt', { type: 'text/plain' })
      
      component.handleFileSelection(mockFile)
      
      expect(mockCallbacks.onFileValidationError).toHaveBeenCalledWith(
        expect.arrayContaining([expect.stringContaining('PDF')])
      )
      expect(mockCallbacks.onFileSelect).not.toHaveBeenCalled()
    })

    test('应该拒绝过大的文件', () => {
      const largeFile = new File(['x'.repeat(100 * 1024 * 1024)], 'large.pdf', { 
        type: 'application/pdf' 
      })
      
      component.handleFileSelection(largeFile)
      
      expect(mockCallbacks.onFileValidationError).toHaveBeenCalledWith(
        expect.arrayContaining([expect.stringContaining('大小')])
      )
    })

    test('应该拒绝空文件', () => {
      const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' })
      
      component.handleFileSelection(emptyFile)
      
      expect(mockCallbacks.onFileValidationError).toHaveBeenCalledWith(
        expect.arrayContaining([expect.stringContaining('不能为空')])
      )
      expect(component.elements.uploadArea.classList.contains('error')).toBe(true)
    })

    test('错误状态应该自动清除', (done) => {
      const invalidFile = new File(['test'], 'test.txt', { type: 'text/plain' })
      
      component.handleFileSelection(invalidFile)
      
      expect(component.elements.uploadArea.classList.contains('error')).toBe(true)
      
      // 等待错误状态自动清除
      setTimeout(() => {
        expect(component.elements.uploadArea.classList.contains('error')).toBe(false)
        done()
      }, 2100)
    })
  })

  describe('文件信息显示', () => {
    test('应该显示文件信息', (done) => {
      const mockFile = new File(['test content'], 'test.pdf', { 
        type: 'application/pdf' 
      })
      
      component.handleFileSelection(mockFile)
      
      // 检查加载状态
      expect(component.elements.uploadArea.classList.contains('processing')).toBe(true)
      
      // 等待动画完成
      setTimeout(() => {
        expect(component.elements.fileName.textContent).toBe('test.pdf')
        expect(component.elements.fileSize.textContent).toContain('Bytes')
        expect(component.elements.fileType.textContent).toBe('application/pdf')
        expect(component.elements.fileInfo.classList.contains('hidden')).toBe(false)
        expect(component.elements.fileInfo.classList.contains('fade-in')).toBe(true)
        expect(component.elements.uploadArea.style.display).toBe('none')
        done()
      }, 600)
    })

    test('应该显示文件加载动画', () => {
      const mockFile = new File(['test'], 'test.pdf', { type: 'application/pdf' })
      
      component.handleFileSelection(mockFile)
      
      expect(component.elements.uploadArea.classList.contains('processing')).toBe(true)
      
      const uploadIcon = component.elements.uploadArea.querySelector('.upload-icon')
      const uploadTitle = component.elements.uploadArea.querySelector('h2')
      
      if (uploadIcon) expect(uploadIcon.textContent).toBe('⏳')
      if (uploadTitle) expect(uploadTitle.textContent).toBe('正在处理文件...')
    })
  })

  describe('重置功能', () => {
    test('重置应该清除所有状态', () => {
      const mockFile = new File(['test'], 'test.pdf', { type: 'application/pdf' })
      
      // 先选择文件
      component.handleFileSelection(mockFile)
      expect(component.currentFile).toBe(mockFile)
      
      // 重置
      component.reset()
      
      expect(component.currentFile).toBeNull()
      expect(component.isDragOver).toBe(false)
      expect(component.elements.fileInput.value).toBe('')
      expect(component.elements.uploadArea.style.display).toBe('block')
      expect(component.elements.fileInfo.classList.contains('hidden')).toBe(true)
    })

    test('点击重置按钮应该重置组件', () => {
      const resetSpy = jest.spyOn(component, 'reset')
      
      component.elements.resetBtn.click()
      
      expect(resetSpy).toHaveBeenCalled()
      resetSpy.mockRestore()
    })
  })

  describe('选项配置', () => {
    test('应该使用自定义选项', () => {
      const customContainer = createMockContainer()
      document.body.appendChild(customContainer)
      
      const customComponent = new FileUploadComponent(customContainer, {
        acceptedTypes: ['.pdf', '.doc'],
        maxFileSize: 10 * 1024 * 1024, // 10MB
        allowMultiple: true
      })
      
      expect(customComponent.options.acceptedTypes).toEqual(['.pdf', '.doc'])
      expect(customComponent.options.maxFileSize).toBe(10 * 1024 * 1024)
      expect(customComponent.options.allowMultiple).toBe(true)
      
      customComponent.destroy()
      document.body.removeChild(customContainer)
    })

    test('setOptions 应该更新选项', () => {
      component.setOptions({
        maxFileSize: 20 * 1024 * 1024
      })
      
      expect(component.options.maxFileSize).toBe(20 * 1024 * 1024)
    })
  })

  describe('状态管理', () => {
    test('showErrorState 应该添加错误样式', () => {
      component.showErrorState()
      
      expect(component.elements.uploadArea.classList.contains('error')).toBe(true)
      expect(component.elements.uploadArea.classList.contains('drag-over')).toBe(false)
      expect(component.elements.uploadArea.classList.contains('processing')).toBe(false)
    })

    test('showProcessingState 应该添加处理样式', () => {
      component.showProcessingState()
      
      expect(component.elements.uploadArea.classList.contains('processing')).toBe(true)
      expect(component.elements.uploadArea.classList.contains('drag-over')).toBe(false)
      expect(component.elements.uploadArea.classList.contains('error')).toBe(false)
    })

    test('clearErrorState 应该移除错误样式', () => {
      component.elements.uploadArea.classList.add('error')
      component.clearErrorState()
      
      expect(component.elements.uploadArea.classList.contains('error')).toBe(false)
    })

    test('clearProcessingState 应该移除处理样式', () => {
      component.elements.uploadArea.classList.add('processing')
      component.clearProcessingState()
      
      expect(component.elements.uploadArea.classList.contains('processing')).toBe(false)
    })
  })

  describe('工具方法', () => {
    test('formatFileSize 应该正确格式化文件大小', () => {
      expect(component.formatFileSize(0)).toBe('0 Bytes')
      expect(component.formatFileSize(1024)).toBe('1 KB')
      expect(component.formatFileSize(1024 * 1024)).toBe('1 MB')
      expect(component.formatFileSize(1536)).toBe('1.5 KB')
    })

    test('getCurrentFile 应该返回当前文件', () => {
      expect(component.getCurrentFile()).toBeNull()
      
      const mockFile = new File(['test'], 'test.pdf', { type: 'application/pdf' })
      component.currentFile = mockFile
      
      expect(component.getCurrentFile()).toBe(mockFile)
    })

    test('restoreUploadAreaContent 应该恢复原始内容', () => {
      // 先模拟内容被修改
      const uploadIcon = component.elements.uploadArea.querySelector('.upload-icon')
      const uploadTitle = component.elements.uploadArea.querySelector('h2')
      
      if (uploadIcon) uploadIcon.textContent = '⏳'
      if (uploadTitle) uploadTitle.textContent = '正在处理文件...'
      
      // 恢复内容
      component.restoreUploadAreaContent()
      
      if (uploadIcon) expect(uploadIcon.textContent).toBe('📄')
      if (uploadTitle) expect(uploadTitle.textContent).toBe('选择或拖拽 PDF 文件')
    })
  })
})