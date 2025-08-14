import { FileInfo } from "../FileInfo.js";

describe("FileInfo", () => {
  let mockFile;

  beforeEach(() => {
    mockFile = new File(["test content"], "test.pdf", {
      type: "application/pdf",
      lastModified: 1640995200000, // 2022-01-01 00:00:00
    });
  });

  describe("构造函数", () => {
    test("应该从 File 对象创建 FileInfo", () => {
      const fileInfo = new FileInfo(mockFile);

      expect(fileInfo.name).toBe("test.pdf");
      expect(fileInfo.size).toBe(mockFile.size);
      expect(fileInfo.type).toBe("application/pdf");
      expect(fileInfo.lastModified).toBe(1640995200000);
      expect(fileInfo.isEncrypted).toBe(false);
    });

    test("应该处理空文件对象", () => {
      const fileInfo = new FileInfo({});

      expect(fileInfo.name).toBe("");
      expect(fileInfo.size).toBe(0);
      expect(fileInfo.type).toBe("");
      expect(fileInfo.lastModified).toBeGreaterThan(0);
      expect(fileInfo.isEncrypted).toBe(false);
    });
  });

  describe("静态方法", () => {
    test("fromFile 应该创建 FileInfo 实例", () => {
      const fileInfo = FileInfo.fromFile(mockFile);

      expect(fileInfo).toBeInstanceOf(FileInfo);
      expect(fileInfo.name).toBe("test.pdf");
    });

    test("fromObject 应该从普通对象创建实例", () => {
      const obj = {
        name: "test.pdf",
        size: 1024,
        type: "application/pdf",
        lastModified: 1640995200000,
        isEncrypted: true,
      };

      const fileInfo = FileInfo.fromObject(obj);

      expect(fileInfo).toBeInstanceOf(FileInfo);
      expect(fileInfo.name).toBe("test.pdf");
      expect(fileInfo.size).toBe(1024);
      expect(fileInfo.isEncrypted).toBe(true);
    });

    test("fromJSON 应该从 JSON 字符串创建实例", () => {
      const json = JSON.stringify({
        name: "test.pdf",
        size: 1024,
        type: "application/pdf",
      });

      const fileInfo = FileInfo.fromJSON(json);

      expect(fileInfo).toBeInstanceOf(FileInfo);
      expect(fileInfo.name).toBe("test.pdf");
      expect(fileInfo.size).toBe(1024);
    });

    test("fromJSON 应该处理无效 JSON", () => {
      expect(() => {
        FileInfo.fromJSON("invalid json");
      }).toThrow("无效的 JSON 格式");
    });
  });

  describe("验证方法", () => {
    test("isValidPdf 应该验证 PDF 文件", () => {
      const pdfFile = new FileInfo({
        name: "test.pdf",
        type: "application/pdf",
      });
      const txtFile = new FileInfo({ name: "test.txt", type: "text/plain" });
      const pdfWithoutType = new FileInfo({ name: "test.pdf", type: "" });

      expect(pdfFile.isValidPdf()).toBe(true);
      expect(txtFile.isValidPdf()).toBe(false);
      expect(pdfWithoutType.isValidPdf()).toBe(true); // 基于文件扩展名
    });

    test("isValidSize 应该验证文件大小", () => {
      const smallFile = new FileInfo({ size: 1024 });
      const largeFile = new FileInfo({ size: 100 * 1024 * 1024 }); // 100MB
      const emptyFile = new FileInfo({ size: 0 });

      expect(smallFile.isValidSize()).toBe(true);
      expect(largeFile.isValidSize()).toBe(false);
      expect(emptyFile.isValidSize()).toBe(false);

      // 自定义大小限制
      expect(largeFile.isValidSize(200 * 1024 * 1024)).toBe(true);
    });

    test("validate 应该返回验证结果", () => {
      const validFile = new FileInfo({
        name: "test.pdf",
        type: "application/pdf",
        size: 1024,
      });

      const invalidFile = new FileInfo({
        name: "",
        type: "text/plain",
        size: 0,
      });

      const validResult = validFile.validate();
      const invalidResult = invalidFile.validate();

      expect(validResult.isValid).toBe(true);
      expect(validResult.errors).toHaveLength(0);

      expect(invalidResult.isValid).toBe(false);
      expect(invalidResult.errors).toContain("文件名不能为空");
      expect(invalidResult.errors).toContain("文件必须是 PDF 格式");
      expect(invalidResult.errors).toContain("文件不能为空");
    });
  });

  describe("格式化方法", () => {
    test("getFormattedSize 应该格式化文件大小", () => {
      expect(new FileInfo({ size: 0 }).getFormattedSize()).toBe("0 Bytes");
      expect(new FileInfo({ size: 1024 }).getFormattedSize()).toBe("1 KB");
      expect(new FileInfo({ size: 1024 * 1024 }).getFormattedSize()).toBe(
        "1 MB"
      );
      expect(new FileInfo({ size: 1536 }).getFormattedSize()).toBe("1.5 KB");
    });

    test("getFormattedDate 应该格式化日期", () => {
      const fileInfo = new FileInfo({ lastModified: 1640995200000 });
      const formatted = fileInfo.getFormattedDate();

      expect(formatted).toContain("2022");
      expect(typeof formatted).toBe("string");
    });
  });

  describe("文件名处理", () => {
    test("getExtension 应该返回文件扩展名", () => {
      expect(new FileInfo({ name: "test.pdf" }).getExtension()).toBe("pdf");
      expect(new FileInfo({ name: "test.PDF" }).getExtension()).toBe("pdf");
      expect(new FileInfo({ name: "test" }).getExtension()).toBe("");
      expect(new FileInfo({ name: "test.backup.pdf" }).getExtension()).toBe(
        "pdf"
      );
    });

    test("getBaseName 应该返回不带扩展名的文件名", () => {
      expect(new FileInfo({ name: "test.pdf" }).getBaseName()).toBe("test");
      expect(new FileInfo({ name: "test.backup.pdf" }).getBaseName()).toBe(
        "test.backup"
      );
      expect(new FileInfo({ name: "test" }).getBaseName()).toBe("test");
    });

    test("getEncryptedFileName 应该生成加密文件名", () => {
      const fileInfo = new FileInfo({ name: "document.pdf" });

      expect(fileInfo.getEncryptedFileName()).toBe("document_encrypted.pdf");
    });

    test("getDecryptedFileName 应该生成解密文件名", () => {
      const normalFile = new FileInfo({ name: "document.pdf" });
      const encryptedFile = new FileInfo({ name: "document_encrypted.pdf" });

      expect(normalFile.getDecryptedFileName()).toBe("document_decrypted.pdf");
      expect(encryptedFile.getDecryptedFileName()).toBe(
        "document_decrypted.pdf"
      );
    });
  });

  describe("序列化", () => {
    test("toObject 应该转换为普通对象", () => {
      const fileInfo = new FileInfo(mockFile);
      const obj = fileInfo.toObject();

      expect(obj).toHaveProperty("name", "test.pdf");
      expect(obj).toHaveProperty("size", mockFile.size);
      expect(obj).toHaveProperty("formattedSize");
      expect(obj).toHaveProperty("formattedDate");
      expect(obj).toHaveProperty("extension", "pdf");
      expect(obj).toHaveProperty("baseName", "test");
    });

    test("toJSON 应该转换为 JSON 字符串", () => {
      const fileInfo = new FileInfo(mockFile);
      const json = fileInfo.toJSON();

      expect(typeof json).toBe("string");
      expect(() => JSON.parse(json)).not.toThrow();

      const parsed = JSON.parse(json);
      expect(parsed.name).toBe("test.pdf");
    });
  });
});
