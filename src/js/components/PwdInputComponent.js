/**
 * 密码输入组件
 * 支持加密和解密模式，包含 owner password 和 user password
 */
export class PwdInputComponent {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      showStrengthIndicator: true,
      minLength: 6,
      maxLength: 128,
      onPasswordSubmit: null,
      onCancel: null,
      ...options,
    };

    this.currentMode = null; // 'encrypt' or 'decrypt'
    this.elements = {};

    this.initialize();
  }

  /**
   * 初始化组件
   */
  initialize() {
    this.findElements();
    this.bindEvents();
  }

  /**
   * 查找 DOM 元素
   */
  findElements() {
    this.elements = {
      passwordSection: document.getElementById("password-section"),
      passwordTitle: document.getElementById("password-title"),
      encryptionOptions: document.querySelector(".encryption-options"),
      ownerPasswordGroup: document.querySelector(
        ".password-group:first-of-type"
      ),
      userPasswordGroup: document.querySelector(".password-group:last-of-type"),
      ownerPassword: document.getElementById("owner-password"),
      ownerPasswordConfirm: document.getElementById("owner-password-confirm"),
      userPassword: document.getElementById("user-password"),
      userPasswordConfirm: document.getElementById("user-password-confirm"),
      confirmBtn: document.getElementById("confirm-password"),
      cancelBtn: document.getElementById("cancel-password"),
    };
  }

  /**
   * 绑定事件监听器
   */
  bindEvents() {
    // 密码强度检测
    if (this.elements.ownerPassword) {
      this.elements.ownerPassword.addEventListener("input", (e) => {
        this.updatePasswordStrength(e.target.value, "owner");
        this.validatePasswordMatch("owner");
      });
    }

    if (this.elements.ownerPasswordConfirm) {
      this.elements.ownerPasswordConfirm.addEventListener("input", () => {
        this.validatePasswordMatch("owner");
      });
    }

    if (this.elements.userPassword) {
      this.elements.userPassword.addEventListener("input", (e) => {
        this.updatePasswordStrength(e.target.value, "user");
        this.validatePasswordMatch("user");
      });
    }

    if (this.elements.userPasswordConfirm) {
      this.elements.userPasswordConfirm.addEventListener("input", () => {
        this.validatePasswordMatch("user");
      });
    }

    // 密码可见性切换
    this.bindPasswordToggleEvents();
  }

  /**
   * 显示密码输入界面
   */
  show(mode) {
    this.currentMode = mode;

    if (this.elements.passwordSection) {
      this.elements.passwordSection.classList.remove("hidden");
      this.elements.passwordSection.classList.add("fade-in");
    }

    if (mode === "encrypt") {
      this.showEncryptionMode();
    } else {
      this.showDecryptionMode();
    }
  }

  /**
   * 隐藏密码输入界面
   */
  hide() {
    if (this.elements.passwordSection) {
      this.elements.passwordSection.classList.add("hidden");
      this.elements.passwordSection.classList.remove("fade-in");
    }

    this.reset();
  } /**

   * 显示加密模式
   */
  showEncryptionMode() {
    if (this.elements.passwordTitle) {
      this.elements.passwordTitle.textContent = "设置加密参数";
    }

    // 显示所有加密相关选项
    if (this.elements.encryptionOptions) {
      this.elements.encryptionOptions.style.display = "block";
    }

    if (this.elements.ownerPasswordGroup) {
      this.elements.ownerPasswordGroup.style.display = "block";
      const label =
        this.elements.ownerPasswordGroup.querySelector(".password-label");
      if (label) {
        label.innerHTML = "所有者密码 (必需)";
      }
    }

    if (this.elements.userPasswordGroup) {
      this.elements.userPasswordGroup.style.display = "block";
    }

    // 显示确认密码输入框
    this.showConfirmInputs(true);

    if (this.elements.confirmBtn) {
      this.elements.confirmBtn.textContent = "开始加密";
    }
  }

  /**
   * 显示解密模式
   */
  showDecryptionMode() {
    if (this.elements.passwordTitle) {
      this.elements.passwordTitle.textContent = "输入解密密码";
    }

    // 隐藏加密选项
    if (this.elements.encryptionOptions) {
      this.elements.encryptionOptions.style.display = "none";
    }

    if (this.elements.userPasswordGroup) {
      this.elements.userPasswordGroup.style.display = "none";
    }

    if (this.elements.ownerPasswordGroup) {
      this.elements.ownerPasswordGroup.style.display = "block";
      const label =
        this.elements.ownerPasswordGroup.querySelector(".password-label");
      if (label) {
        label.innerHTML = `解密密码
          <span class="password-hint">输入用于加密此文件的密码（所有者密码或用户密码）</span>`;
      }

      // 为解密模式添加特殊样式
      this.elements.ownerPasswordGroup.classList.add("decrypt-mode");
    }

    // 隐藏确认密码输入框
    this.showConfirmInputs(false);

    if (this.elements.confirmBtn) {
      this.elements.confirmBtn.textContent = "开始解密";
    }

    // 添加解密提示信息
    this.showDecryptionHint();
  }

  /**
   * 显示解密提示信息
   */
  showDecryptionHint() {
    // 检查是否已经有提示信息
    let hintElement = document.getElementById("decryption-hint");
    if (!hintElement) {
      hintElement = document.createElement("div");
      hintElement.id = "decryption-hint";
      hintElement.className = "decryption-hint";
      hintElement.innerHTML = `
        <div class="hint-icon">💡</div>
        <div class="hint-content">
          <h4>解密提示</h4>
          <ul>
            <li>请输入创建此加密PDF时设置的密码</li>
            <li>系统会自动尝试所有者密码和用户密码</li>
            <li>如果密码错误，请检查大小写和特殊字符</li>
          </ul>
        </div>
      `;

      // 插入到密码组之前
      if (this.elements.ownerPasswordGroup) {
        this.elements.ownerPasswordGroup.parentNode.insertBefore(
          hintElement,
          this.elements.ownerPasswordGroup
        );
      }
    }
  }

  /**
   * 显示或隐藏确认密码输入框
   */
  showConfirmInputs(show) {
    const confirmInputs = [
      document.getElementById("owner-password-confirm"),
      document.getElementById("user-password-confirm"),
    ];

    confirmInputs.forEach((input) => {
      if (input && input.parentElement) {
        input.parentElement.style.display = show ? "flex" : "none";
      }
    });
  }

  /**
   * 绑定密码可见性切换事件
   */
  bindPasswordToggleEvents() {
    const toggleButtons = [
      { btn: "#toggle-owner-password", input: "#owner-password" },
      {
        btn: "#toggle-owner-password-confirm",
        input: "#owner-password-confirm",
      },
      { btn: "#toggle-user-password", input: "#user-password" },
      { btn: "#toggle-user-password-confirm", input: "#user-password-confirm" },
    ];

    toggleButtons.forEach(({ btn, input }) => {
      const button = document.querySelector(btn);
      const inputElement = document.querySelector(input);

      if (button && inputElement) {
        button.addEventListener("click", () => {
          if (inputElement.type === "password") {
            inputElement.type = "text";
            button.textContent = "🙈";
          } else {
            inputElement.type = "password";
            button.textContent = "👁️";
          }
        });
      }
    });
  } /**

   * 更新密码强度
   */
  updatePasswordStrength(password, type) {
    if (!this.options.showStrengthIndicator) return;

    const strengthIndicator = document.getElementById(
      `${type}-password-strength`
    );
    const strengthFill = document.getElementById(`${type}-strength-fill`);
    const strengthText = document.getElementById(`${type}-strength-text`);

    if (!strengthIndicator || !strengthFill || !strengthText) return;

    const strength = this.calculatePasswordStrength(password);

    strengthIndicator.classList.remove("hidden");
    strengthFill.className = "strength-fill " + strength.level;
    strengthFill.style.width = strength.percentage + "%";
    strengthText.textContent = strength.text;
    strengthText.className = "strength-text " + strength.level;
  }

  /**
   * 计算密码强度
   */
  calculatePasswordStrength(password) {
    if (!password) {
      return { level: "none", percentage: 0, text: "请输入密码", score: 0 };
    }

    let score = 0;
    const checks = {
      length: password.length >= 8,
      lowercase: /[a-z]/.test(password),
      uppercase: /[A-Z]/.test(password),
      numbers: /\d/.test(password),
      symbols: /[!@#$%^&*(),.?":{}|<>]/.test(password),
      longLength: password.length >= 12,
    };

    if (checks.length) score += 2;
    if (checks.longLength) score += 1;
    if (checks.lowercase) score += 1;
    if (checks.uppercase) score += 1;
    if (checks.numbers) score += 1;
    if (checks.symbols) score += 2;

    if (score < 3) {
      return { level: "weak", percentage: 25, text: "密码强度：弱", score };
    } else if (score < 5) {
      return { level: "fair", percentage: 50, text: "密码强度：一般", score };
    } else if (score < 7) {
      return { level: "good", percentage: 75, text: "密码强度：良好", score };
    } else {
      return {
        level: "strong",
        percentage: 100,
        text: "密码强度：很强",
        score,
      };
    }
  }

  /**
   * 验证密码匹配
   */
  validatePasswordMatch(type) {
    const password = document.getElementById(`${type}-password`);
    const passwordConfirm = document.getElementById(`${type}-password-confirm`);

    if (!password || !passwordConfirm) return;

    const isMatch = password.value === passwordConfirm.value;
    const isEmpty = !password.value && !passwordConfirm.value;

    if (isEmpty) {
      password.classList.remove("match", "mismatch");
      passwordConfirm.classList.remove("match", "mismatch");
    } else if (isMatch) {
      password.classList.add("match");
      password.classList.remove("mismatch");
      passwordConfirm.classList.add("match");
      passwordConfirm.classList.remove("mismatch");
    } else {
      password.classList.add("mismatch");
      password.classList.remove("match");
      passwordConfirm.classList.add("mismatch");
      passwordConfirm.classList.remove("match");
    }

    return isMatch;
  } /**

   * 获取加密参数
   */
  getEncryptionOptions() {
    if (this.currentMode !== "encrypt") return null;

    return {
      encryptionMode:
        document.querySelector('input[name="encryption-mode"]:checked')
          ?.value || "aes",
      keyLength:
        document.querySelector('input[name="key-length"]:checked')?.value ||
        "256",
      permissions:
        document.querySelector('input[name="permissions"]:checked')?.value ||
        "none",
      ownerPassword: this.elements.ownerPassword?.value || "",
      userPassword: this.elements.userPassword?.value || "",
    };
  }

  /**
   * 获取解密密码
   */
  getDecryptionPassword() {
    if (this.currentMode !== "decrypt") return null;

    return this.elements.ownerPassword?.value || "";
  }

  /**
   * 验证输入
   */
  validateInput() {
    if (this.currentMode === "encrypt") {
      return this.validateEncryptionInput();
    } else {
      return this.validateDecryptionInput();
    }
  }

  /**
   * 验证加密输入
   */
  validateEncryptionInput() {
    const ownerPassword = this.elements.ownerPassword?.value;
    const ownerPasswordConfirm = this.elements.ownerPasswordConfirm?.value;
    const userPassword = this.elements.userPassword?.value;
    const userPasswordConfirm = this.elements.userPasswordConfirm?.value;

    // 验证所有者密码
    if (!ownerPassword) {
      return { valid: false, message: "请输入所有者密码" };
    }

    if (ownerPassword.length < this.options.minLength) {
      return {
        valid: false,
        message: `所有者密码长度至少 ${this.options.minLength} 位`,
      };
    }

    if (ownerPassword !== ownerPasswordConfirm) {
      return { valid: false, message: "所有者密码不匹配" };
    }

    // 验证用户密码（如果输入了）
    if (userPassword && userPassword !== userPasswordConfirm) {
      return { valid: false, message: "用户密码不匹配" };
    }

    if (userPassword && userPassword.length < this.options.minLength) {
      return {
        valid: false,
        message: `用户密码长度至少 ${this.options.minLength} 位`,
      };
    }

    return { valid: true };
  }

  /**
   * 验证解密输入
   */
  validateDecryptionInput() {
    const password = this.elements.ownerPassword?.value;

    if (!password) {
      return { valid: false, message: "请输入解密密码" };
    }

    return { valid: true };
  }

  /**
   * 重置组件
   */
  reset() {
    // 清空所有密码输入
    const passwordInputs = [
      this.elements.ownerPassword,
      this.elements.ownerPasswordConfirm,
      this.elements.userPassword,
      this.elements.userPasswordConfirm,
    ];

    passwordInputs.forEach((input) => {
      if (input) {
        input.value = "";
        input.classList.remove("match", "mismatch");
      }
    });

    // 隐藏密码强度指示器
    const strengthIndicators = [
      document.getElementById("owner-password-strength"),
      document.getElementById("user-password-strength"),
    ];

    strengthIndicators.forEach((indicator) => {
      if (indicator) {
        indicator.classList.add("hidden");
      }
    });

    // 重置密码可见性
    const toggleButtons = document.querySelectorAll(".btn-icon");
    toggleButtons.forEach((btn) => {
      btn.textContent = "👁️";
    });

    const allPasswordInputs = document.querySelectorAll(".password-input");
    allPasswordInputs.forEach((input) => {
      input.type = "password";
    });

    // 移除解密模式的特殊样式
    if (this.elements.ownerPasswordGroup) {
      this.elements.ownerPasswordGroup.classList.remove("decrypt-mode");
    }

    // 移除解密提示
    const decryptionHint = document.getElementById("decryption-hint");
    if (decryptionHint) {
      decryptionHint.remove();
    }

    this.currentMode = null;
  }

  /**
   * 销毁组件
   */
  destroy() {
    this.reset();
    // 移除事件监听器等清理工作
  }
}
