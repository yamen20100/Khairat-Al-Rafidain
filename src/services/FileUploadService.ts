/**
 * File Upload Service with Resilient Exponential Backoff Retry,
 * Client-Side Compression, Timeout Handling (30s), and Progress Reporting.
 */

import { validateFile, computeFileChecksum, DEFAULT_MAX_FILE_SIZE } from "../lib/fileValidator";

export interface UploadProgressCallback {
  (progressPercent: number): void;
}

export interface UploadResult {
  success: boolean;
  mediaUrl?: string;
  checksum?: string;
  error?: string;
  isOfflineQueued?: boolean;
}

export class FileUploadService {
  private static UPLOAD_TIMEOUT_MS = 30000; // 30 seconds
  private static MAX_RETRIES = 3;

  /**
   * Compresses and resizes image before network transmission
   */
  public static async compressImage(
    file: File,
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 0.75
  ): Promise<string> {
    const validation = validateFile(file);
    if (!validation.isValid) {
      throw new Error(validation.errorMessage || "الملف التالف أو غير مدعوم.");
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;

        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > maxWidth) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
              }
            } else {
              if (height > maxHeight) {
                width = Math.round((width * maxHeight) / height);
                height = maxHeight;
              }
            }

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext("2d");
            if (!ctx) {
              return reject(new Error("تعذر إنشاء محرك معالجة الصور بالمتصفح."));
            }

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            // JPEG has no alpha channel. Paint a solid background first so
            // transparent PNG/WebP uploads are not encoded with black pixels.
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);

            const compressedBase64 = canvas.toDataURL("image/jpeg", quality);
            resolve(compressedBase64);
          } catch (e) {
            reject(new Error("حدث خطأ أثناء ضبط أبعاد الصورة الضوئية."));
          }
        };

        img.onerror = () => reject(new Error("الملف تالف أو تعذر تحميل بيانات الصورة."));
      };

      reader.onerror = () => reject(new Error("فشل قراءة الملف من ذاكرة الجهاز."));
    });
  }

  /**
   * Uploads base64 image payload to central server with timeout and retry logic
   */
  public static async uploadMediaWithRetry(
    mediaBase64: string,
    originalName?: string,
    onProgress?: UploadProgressCallback,
    cancelSignal?: AbortSignal
  ): Promise<UploadResult> {
    if (!mediaBase64) {
      return {
        success: false,
        error: "لم يتم توفير أي بيانات صورة للإرسال."
      };
    }

    const checksum = await computeFileChecksum(mediaBase64);
    let attempt = 0;
    let lastError = "فشل الاتصال بالسيرفر";

    while (attempt < this.MAX_RETRIES) {
      attempt++;
      if (cancelSignal?.aborted) {
        return { success: false, error: "تم إلغاء عملية رفع الصورة بواسطة المستخدم." };
      }

      if (onProgress) {
        onProgress(Math.min(90, attempt * 30));
      }

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.UPLOAD_TIMEOUT_MS);

        if (cancelSignal) {
          cancelSignal.addEventListener("abort", () => controller.abort());
        }

        const response = await fetch("/api/db/upload-media", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(typeof localStorage !== "undefined" && localStorage.getItem("kf_session_token")
              ? { "x-session-token": localStorage.getItem("kf_session_token") as string }
              : {})
          },
          body: JSON.stringify({ mediaBase64, originalName, checksum }),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.url) {
            if (onProgress) onProgress(100);
            return {
              success: true,
              mediaUrl: data.url,
              checksum
            };
          } else {
            lastError = data.error || "فشل معالجة الصورة بالسيرفر.";
          }
        } else {
          if (response.status === 413) {
            lastError = "حجم البيانات كبير جداً (413 Payload Too Large). تم حفظ التقرير محلياً.";
            break;
          } else if (response.status === 500) {
            lastError = "حدث خطأ داخلي بالسيرفر أثناء حفظ الصورة (500 Server Error).";
          } else if (response.status === 503) {
            lastError = "الخادم مشغول حالياً (503 Service Unavailable). جاري إعادة المحاولة.";
          } else {
            lastError = `خطأ في خادم الإدارة (${response.status}).`;
          }
        }
      } catch (err: any) {
        if (err.name === "AbortError") {
          if (cancelSignal?.aborted) {
            return { success: false, error: "تم إلغاء عملية رفع الملف بناءً على طلبك." };
          }
          lastError = "استغرق السيرفر وقتاً طويلاً للإجابة (انتهت مهلة 30 ثانية).";
        } else {
          lastError = "تعذر الاتصال بالسيرفر. تأكد من الاتصال بشبكة الواي فاي أو السيرفر الرئيسي.";
        }
      }

      // Wait exponential backoff before next retry (1s, 2s, 4s)
      if (attempt < this.MAX_RETRIES) {
        const delay = Math.pow(2, attempt - 1) * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    return {
      success: false,
      checksum,
      error: lastError
    };
  }
}
