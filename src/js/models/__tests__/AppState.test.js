import { AppState } from '../AppState.js'
import { OperationResult } from '../OperationResult.js'

describe('AppState', () => {
  let appState

  beforeEach(() => {
    appState = new AppState()
  })

  afterEach(() => {
    // 清理所有订阅
    appState.subscribers.clear()
  })

  describe('初始化', () => {
    test('应该有正确的初始状态', () => {
      const state = appState.getState()
      
      expect(state.currentFile).toBeNull()
      expect(state.currentFileBuffer).toBeNull()
      expect(state.isProcessing).toBe(false)
      expect(state.currentOperation).toBeNull()
      expect(state.error).toBeNull()
      expect(state.pdfcpuReady).toBe(false)
      expect(state.progress).toBe(0)
      expect(state.result).toBeNull()
    })
  })

  describe('状态更新', () => {
    test('setState 应该更新状态', () => {
      appState.setState({ isProcessing: true, progress: 50 })
      
      expect(appState.get('isProcessing')).toBe(true)
      expect(appState.get('progress')).toBe(50)
    })

    test('setState 应该保持其他状态不变', () => {
      appState.setState({ isProcessing: true })
      
      expect(appState.get('isProcessing')).toBe(true)
      expect(appState.get('currentFile')).toBeNull()
      expect(appState.get('progress')).toBe(0)
    })

    test('get 方法应该返回正确的状态值', () => {
      appState.setState({ progress: 75 })
      
      expect(appState.get('progress')).toBe(75)
      expect(appState.get('nonexistent')).toBeUndefined()
    })
  })

  describe('订阅机制', () => {
    test('subscribe 应该返回订阅ID', () => {
      const callback = jest.fn()
      const id = appState.subscribe(callback)
      
      expect(typeof id).toBe('number')
      expect(id).toBeGreaterThanOrEqual(0)
    })

    test('状态变化应该通知订阅者', () => {
      const callback = jest.fn()
      appState.subscribe(callback)
      
      appState.setState({ isProcessing: true })
      
      expect(callback).toHaveBeenCalledTimes(1)
      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({ isProcessing: true }),
        expect.objectContaining({ isProcessing: false }),
        expect.any(Set)
      )
    })

    test('应该只通知监听特定属性的订阅者', () => {
      const generalCallback = jest.fn()
      const specificCallback = jest.fn()
      
      appState.subscribe(generalCallback)
      appState.subscribe(specificCallback, ['progress'])
      
      appState.setState({ isProcessing: true })
      
      expect(generalCallback).toHaveBeenCalledTimes(1)
      expect(specificCallback).not.toHaveBeenCalled()
      
      appState.setState({ progress: 50 })
      
      expect(generalCallback).toHaveBeenCalledTimes(2)
      expect(specificCallback).toHaveBeenCalledTimes(1)
    })

    test('unsubscribe 应该移除订阅者', () => {
      const callback = jest.fn()
      const id = appState.subscribe(callback)
      
      appState.setState({ isProcessing: true })
      expect(callback).toHaveBeenCalledTimes(1)
      
      appState.unsubscribe(id)
      appState.setState({ progress: 50 })
      
      expect(callback).toHaveBeenCalledTimes(1)
    })

    test('订阅者回调出错不应该影响其他订阅者', () => {
      const errorCallback = jest.fn(() => {
        throw new Error('回调错误')
      })
      const normalCallback = jest.fn()
      
      appState.subscribe(errorCallback)
      appState.subscribe(normalCallback)
      
      // 模拟 console.error 以避免测试输出错误信息
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation()
      
      appState.setState({ isProcessing: true })
      
      expect(errorCallback).toHaveBeenCalledTimes(1)
      expect(normalCallback).toHaveBeenCalledTimes(1)
      expect(consoleSpy).toHaveBeenCalledWith('状态订阅者回调执行错误:', expect.any(Error))
      
      consoleSpy.mockRestore()
    })
  })

  describe('便捷方法', () => {
    test('setFile 应该设置文件并清除错误', () => {
      const file = new File(['test'], 'test.pdf', { type: 'application/pdf' })
      appState.setState({ error: new Error('之前的错误') })
      
      appState.setFile(file)
      
      expect(appState.get('currentFile')).toBe(file)
      expect(appState.get('error')).toBeNull()
    })

    test('setFileBuffer 应该设置文件缓冲区', () => {
      const buffer = new ArrayBuffer(100)
      
      appState.setFileBuffer(buffer)
      
      expect(appState.get('currentFileBuffer')).toBe(buffer)
    })

    test('startProcessing 应该设置处理状态', () => {
      appState.startProcessing('encrypt')
      
      expect(appState.get('isProcessing')).toBe(true)
      expect(appState.get('currentOperation')).toBe('encrypt')
      expect(appState.get('progress')).toBe(0)
      expect(appState.get('error')).toBeNull()
      expect(appState.get('result')).toBeNull()
    })

    test('updateProgress 应该更新进度', () => {
      appState.updateProgress(75)
      expect(appState.get('progress')).toBe(75)
      
      // 测试边界值
      appState.updateProgress(-10)
      expect(appState.get('progress')).toBe(0)
      
      appState.updateProgress(150)
      expect(appState.get('progress')).toBe(100)
    })

    test('completeProcessing 应该完成处理', () => {
      const result = OperationResult.success({
        operation: 'encrypt',
        data: new ArrayBuffer(100)
      })
      
      appState.completeProcessing(result)
      
      expect(appState.get('isProcessing')).toBe(false)
      expect(appState.get('progress')).toBe(100)
      expect(appState.get('result')).toBe(result)
      expect(appState.get('error')).toBeNull()
    })

    test('completeProcessing 失败时应该设置错误', () => {
      const result = OperationResult.failure('加密失败')
      
      appState.completeProcessing(result)
      
      expect(appState.get('isProcessing')).toBe(false)
      expect(appState.get('result')).toBe(result)
      expect(appState.get('error')).toBeInstanceOf(Error)
      expect(appState.get('error').message).toBe('加密失败')
    })

    test('setError 应该设置错误并停止处理', () => {
      appState.setState({ isProcessing: true })
      
      appState.setError('测试错误')
      
      expect(appState.get('error')).toBeInstanceOf(Error)
      expect(appState.get('error').message).toBe('测试错误')
      expect(appState.get('isProcessing')).toBe(false)
    })

    test('setError 应该接受 Error 对象', () => {
      const error = new Error('测试错误对象')
      
      appState.setError(error)
      
      expect(appState.get('error')).toBe(error)
    })

    test('clearError 应该清除错误', () => {
      appState.setState({ error: new Error('测试错误') })
      
      appState.clearError()
      
      expect(appState.get('error')).toBeNull()
    })

    test('setPdfcpuReady 应该设置就绪状态', () => {
      appState.setPdfcpuReady(true)
      expect(appState.get('pdfcpuReady')).toBe(true)
      
      appState.setPdfcpuReady(false)
      expect(appState.get('pdfcpuReady')).toBe(false)
    })

    test('reset 应该重置所有状态', () => {
      // 设置一些状态
      appState.setState({
        currentFile: new File(['test'], 'test.pdf'),
        isProcessing: true,
        progress: 50,
        error: new Error('测试错误')
      })
      
      appState.reset()
      
      const state = appState.getState()
      expect(state.currentFile).toBeNull()
      expect(state.isProcessing).toBe(false)
      expect(state.progress).toBe(0)
      expect(state.error).toBeNull()
    })
  })

  describe('getSummary', () => {
    test('应该返回状态摘要', () => {
      const file = new File(['test'], 'test.pdf', { type: 'application/pdf' })
      appState.setState({
        currentFile: file,
        isProcessing: true,
        currentOperation: 'encrypt',
        progress: 75,
        pdfcpuReady: true
      })
      
      const summary = appState.getSummary()
      
      expect(summary).toEqual({
        hasFile: true,
        fileName: 'test.pdf',
        isProcessing: true,
        operation: 'encrypt',
        progress: 75,
        hasError: false,
        errorMessage: null,
        pdfcpuReady: true,
        hasResult: false
      })
    })

    test('应该处理空状态', () => {
      const summary = appState.getSummary()
      
      expect(summary).toEqual({
        hasFile: false,
        fileName: null,
        isProcessing: false,
        operation: null,
        progress: 0,
        hasError: false,
        errorMessage: null,
        pdfcpuReady: false,
        hasResult: false
      })
    })
  })
})