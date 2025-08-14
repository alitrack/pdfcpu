import { PwdInputComponent } from '../PwdInputComponent.js'

// 模拟 DOM 环境
const createMockContainer = () => {
  const container = document.createElement('div')
  container.innerHTML = `
    <div class="password-container">
      <h3 id="password-title">输入密码</h3>
      <div class="password-input-group">
        <input type="password" id="password-input" placeholder="请输入密码" class="password-input">
        <button id="toggle-password" class="btn-icon" title="显示/隐藏密码">👁️</button>
      </div>
      <div id="password-strength" class="password-strength hidden">
        <div class="strength-bar">
          <div id="strength-fill" class="strength-fill"></div>
        </div>
        <span id="strength-text" class="strength-text"></span>
      </div>
      <div class="password-actions">
        <button id="confirm-password" class="btn btn-primary">确认</button>
        <button id="cancel-password" class="btn btn-secondary">取消</button>
      </div>
    </div>
  `
  return container
}

describe('PwdInputComponent', () => {
  let container
  let component
  let mockCallbacks

  beforeEach(() => {
    container = createMockContainer()
    document.body.appendChild(container)
    
    mockCallbacks = {
      onPasswordSubmit: jest.fn(),
      onCancel: jest.fn()
    }
    
    component = new PwdInputComponent(container, mockCallbacks)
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
      expect(component.isVisible).toBe(false)
      expect(component.currentMode).toBeNull()
    })

    test('应该找到所有必需的 DOM 元素', () => {
      expect(component.elements.passwordInput).toBeTruthy()
      expect(component.elements.confirmBtn).toBeTruthy()
      expect(component.elements.cancelBtn).toBeTruthy()
    })

    test('缺少必需元素时应该抛出错误', () => {
      const emptyContainer = document.createElement('div')
      
      expect(() => {
        new PwdInputComponent(emptyContainer)
      }).toThrow('PwdInputComponent: 缺少必需的 DOM 元素')
    })
  })

  describe('显示和隐藏', () => {
    test('show 方法应该显示组件', () => {
      component.show('encrypt')
      
      expect(component.isVisible).toBe(true)
      expect(component.currentMode).toBe('encrypt')
      expect(container.classList.contains('hidden')).toBe(false)
      expect(container.classList.contains('fade-in')).toBe(true)
    })

    test('hide 方法应该隐藏组件', () => {
      component.show('encrypt')
      component.hide()
      
      expect(component.isVisible).toBe(false)
      expect(component.currentMode).toBeNull()
      expect(container.classList.contains('hidden')).toBe(true)
      expect(container.classList.contains('fade-in')).toBe(false)
    })

    test('应该根据模式更新标题', () => {
      const titleElement = component.elements.passwordTitle
      
      component.show('encrypt')
      expect(titleElement.textContent).toBe('设置加密密码')
      
      component.show('decrypt')
      expect(titleElement.textContent).toBe('输入解密密码')
    })
  })

  describe('密码验证', () => {
    test('应该验证密码长度', () => {
      expect(component.validatePassword('')).toBe(false)
      expect(component.validatePassword('12345')).toBe(false) // 太短
      expect(component.validatePassword('123456')).toBe(true) // 最小长度
    })

    test('加密模式应该要求更强的密码', () => {
      component.currentMode = 'encrypt'
      
      expect(component.validatePassword('123456')).toBe(false) // 只有数字
      expect(component.validatePassword('abcdef')).toBe(false) // 只有字母
      expect(component.validatePassword('abc123')).toBe(true) // 字母+数字
    })

    test('解密模式密码要求较宽松', () => {
      component.currentMode = 'decrypt'
      
      expect(component.validatePassword('123456')).toBe(true)
      expect(component.validatePassword('abcdef')).toBe(true)
    })
  })

  describe('密码强度计算', () => {
    test('应该正确计算密码强度', () => {
      expect(component.calculatePasswordStrength('').level).toBe('none')
      expect(component.calculatePasswordStrength('123').level).toBe('weak')
      expect(component.calculatePasswordStrength('abc123').level).toBe('fair')
      expect(component.calculatePasswordStrength('Abc123').level).toBe('good')
      expect(component.calculatePasswordStrength('Abc123!@#').level).toBe('strong')
    })

    test('应该返回正确的强度信息', () => {
      const strength = component.calculatePasswordStrength('Abc123!@#')
      
      expect(strength.level).toBe('strong')
      expect(strength.percentage).toBe(100)
      expect(strength.text).toBe('密码强度：很强')
      expect(strength.score).toBeGreaterThan(6)
    })
  })

  describe('用户交互', () => {
    test('输入密码应该更新强度指示器', () => {
      component.show('encrypt')
      const input = component.elements.passwordInput
      
      // 模拟输入
      input.value = 'Abc123'
      input.dispatchEvent(new Event('input'))
      
      expect(component.elements.strengthIndicator.classList.contains('hidden')).toBe(false)
    })

    test('回车键应该提交密码', () => {
      component.show('encrypt')
      const input = component.elements.passwordInput
      
      input.value = 'Abc123'
      const enterEvent = new KeyboardEvent('keypress', { key: 'Enter' })
      input.dispatchEvent(enterEvent)
      
      expect(mockCallbacks.onPasswordSubmit).toHaveBeenCalledWith('Abc123', 'encrypt')
    })

    test('ESC 键应该取消操作', () => {
      component.show('encrypt')
      const input = component.elements.passwordInput
      
      const escEvent = new KeyboardEvent('keydown', { key: 'Escape' })
      input.dispatchEvent(escEvent)
      
      expect(mockCallbacks.onCancel).toHaveBeenCalledWith('encrypt')
    })

    test('点击确认按钮应该提交密码', () => {
      component.show('encrypt')
      const input = component.elements.passwordInput
      const confirmBtn = component.elements.confirmBtn
      
      input.value = 'Abc123'
      confirmBtn.click()
      
      expect(mockCallbacks.onPasswordSubmit).toHaveBeenCalledWith('Abc123', 'encrypt')
    })

    test('点击取消按钮应该取消操作', () => {
      component.show('encrypt')
      const cancelBtn = component.elements.cancelBtn
      
      cancelBtn.click()
      
      expect(mockCallbacks.onCancel).toHaveBeenCalledWith('encrypt')
    })
  })

  describe('密码可见性切换', () => {
    test('应该切换密码可见性', () => {
      const input = component.elements.passwordInput
      const toggleBtn = component.elements.togglePasswordBtn
      
      expect(input.type).toBe('password')
      
      toggleBtn.click()
      expect(input.type).toBe('text')
      expect(toggleBtn.textContent).toBe('🙈')
      
      toggleBtn.click()
      expect(input.type).toBe('password')
      expect(toggleBtn.textContent).toBe('👁️')
    })
  })

  describe('确认按钮状态', () => {
    test('无效密码时应该禁用确认按钮', () => {
      component.show('encrypt')
      const input = component.elements.passwordInput
      const confirmBtn = component.elements.confirmBtn
      
      input.value = '123' // 太短
      input.dispatchEvent(new Event('input'))
      
      expect(confirmBtn.disabled).toBe(true)
      expect(confirmBtn.classList.contains('disabled')).toBe(true)
    })

    test('有效密码时应该启用确认按钮', () => {
      component.show('encrypt')
      const input = component.elements.passwordInput
      const confirmBtn = component.elements.confirmBtn
      
      input.value = 'Abc123'
      input.dispatchEvent(new Event('input'))
      
      expect(confirmBtn.disabled).toBe(false)
      expect(confirmBtn.classList.contains('disabled')).toBe(false)
    })
  })

  describe('验证错误处理', () => {
    test('应该显示验证错误', () => {
      component.show('encrypt')
      const input = component.elements.passwordInput
      
      input.value = '123' // 无效密码
      component.handleConfirm()
      
      expect(input.classList.contains('error')).toBe(true)
      expect(component.elements.strengthText.textContent).toContain('密码长度至少')
    })
  })

  describe('工具方法', () => {
    test('getPassword 应该返回当前密码', () => {
      const input = component.elements.passwordInput
      input.value = 'test123'
      
      expect(component.getPassword()).toBe('test123')
    })

    test('setPlaceholder 应该设置占位符', () => {
      const input = component.elements.passwordInput
      
      component.setPlaceholder('请输入新密码')
      expect(input.placeholder).toBe('请输入新密码')
    })
  })
})