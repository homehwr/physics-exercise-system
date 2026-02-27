<template>
  <div class="exam-result-page">
    <!-- 加载状态 -->
    <div class="loading-overlay" v-if="loading">
      <van-loading size="24px" color="#3498db" vertical>正在加载考试结果...</van-loading>
    </div>

    <!-- 结果展示区域 -->
    <div class="result-container" v-if="!loading && resultData">
      <!-- 顶部装饰 -->
      <div class="result-decorate">
        <div class="decorate-circle circle-1"></div>
        <div class="decorate-circle circle-2"></div>
        <div class="decorate-circle circle-3"></div>
      </div>

      <!-- 结果标题 -->
      <div class="result-header">
        <div class="header-icon">
          <van-icon name="certificate" color="#FFD700" size="40px" />
        </div>
        <h1 class="result-title">考试结果</h1>
        <p class="result-subtitle">{{ getGreetingText() }}，{{ username }}同学！</p>
      </div>

      <!-- 总成绩卡片 -->
      <div class="score-card">
        <div class="score-circle">
          <div class="circle-bg">
            <svg width="140" height="140" viewBox="0 0 140 140">
              <circle cx="70" cy="70" r="60" fill="none" stroke="#f0f0f0" stroke-width="12"></circle>
              <circle
                cx="70"
                cy="70"
                r="60"
                fill="none"
                :stroke="getScoreColor(correctRate)"
                stroke-width="12"
                :stroke-dasharray="`${(correctRate * 377) / 100} 377`"
                stroke-linecap="round"
                transform="rotate(-90 70 70)"
              />
            </svg>
          </div>
          <div class="score-value">
            <span class="score-number">{{ resultData.total_score }}</span>
            <span class="score-unit">分</span>
          </div>
        </div>
        <div class="score-info">
          <p class="score-label">总成绩</p>
          <p class="correct-rate">正确率: {{ correctRate }}%</p>
        </div>
        <!-- 等级标签 -->
        <div class="score-grade-tag" :class="gradeClass">{{ gradeText }}</div>
      </div>

      <!-- 考试信息卡片 -->
      <div class="info-card">
        <h3 class="card-title">考试信息</h3>
        <div class="info-grid">
          <div class="info-item">
            <van-icon name="description" color="#3498db" size="18px" />
            <div class="info-content">
              <p class="info-label">试卷名称</p>
              <p class="info-value">{{ resultData.exam_title }}</p>
            </div>
          </div>

          <div class="info-item">
            <van-icon name="clock-o" color="#3498db" size="18px" />
            <div class="info-content">
              <p class="info-label">答题用时</p>
              <p class="info-value">{{ formatDuration(resultData.total_time_used) }}</p>
            </div>
          </div>

          <div class="info-item">
            <van-icon name="completed" color="#2ecc71" size="18px" />
            <div class="info-content">
              <p class="info-label">题目数量</p>
              <p class="info-value">{{ resultData.question_results.length }}题</p>
            </div>
          </div>

          <div class="info-item">
            <van-icon name="success" color="#2ecc71" size="18px" />
            <div class="info-content">
              <p class="info-label">正确题数</p>
              <p class="info-value">{{ correctCount }}题</p>
            </div>
          </div>

          <div class="info-item">
            <van-icon name="calendar-o" color="#3498db" size="18px" />
            <div class="info-content">
              <p class="info-label">提交时间</p>
              <p class="info-value">{{ formatDateTime(resultData.submit_time) }}</p>
            </div>
          </div>

          <div class="info-item">
            <van-icon name="manager-o" color="#3498db" size="18px" />
            <div class="info-content">
              <p class="info-label">答题人</p>
              <p class="info-value">{{ username }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 成绩分布卡片 -->
      <div class="distribution-card">
        <h3 class="card-title">成绩分布</h3>
        <div class="distribution-bars">
          <div
            v-for="(question, index) in resultData.question_results"
            :key="index"
            class="bar-item"
            :class="{
              'correct-bar': question.is_correct,
              'wrong-bar': !question.is_correct
            }"
            :style="{ height: `${(question.student_score / question.score) * 100}%` }"
            :title="`第${question.order}题: ${question.is_correct ? '正确' : '错误'} ${question.student_score}/${question.score}分`"
          >
            <div class="bar-value">{{ question.student_score }}</div>
          </div>
        </div>
        <div class="bar-labels">
          <div
            v-for="(question, index) in resultData.question_results"
            :key="index"
            class="bar-label"
          >
            {{ question.order }}
          </div>
        </div>
        <div class="distribution-legend">
          <div class="legend-item">
            <span class="legend-color correct-legend"></span>
            <span>正确 ({{ correctCount }}题)</span>
          </div>
          <div class="legend-item">
            <span class="legend-color wrong-legend"></span>
            <span>错误 ({{ resultData.question_results.length - correctCount }}题)</span>
          </div>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="action-buttons">
        <van-button
          round
          type="primary"
          size="large"
          @click="viewExamDetail"
          class="action-button detail-button"
        >
          <van-icon name="description" />
          查看答题详情
        </van-button>

        <van-button
          round
          type="success"
          size="large"
          @click="showShareSheet"
          class="action-button share-button"
        >
          <van-icon name="share" />
          分享成绩
        </van-button>

        <van-button
          round
          type="default"
          size="large"
          @click="backToExamList"
          class="action-button back-button"
        >
          <van-icon name="replay" />
          返回考试列表
        </van-button>
      </div>

      <!-- 提示信息 -->
      <div class="result-tips">
        <p>
          <van-icon name="info-o" color="#3498db" />
          点击“查看答题详情”可查看每道题的答案和解析
        </p>
        <p v-if="!resultData.exam_settings.is_answer_visible">
          <van-icon name="warning-o" color="#f39c12" />
          该试卷设置不允许查看答案
        </p>
        <p v-if="!resultData.exam_settings.is_score_visible">
          <van-icon name="warning-o" color="#f39c12" />
          该试卷设置不允许查看分数
        </p>
      </div>

      <!-- 分享面板 -->
      <van-share-sheet
        v-model="showShareSheetDialog"
        title="分享成绩"
        :options="shareOptions"
        @select="onShareSelect"
      />

      <!-- 分享图片预览（简洁版海报） -->
      <van-popup
        v-model="showSharePreview"
        round
        position="bottom"
        closeable
        close-icon-position="top-left"
        :style="{ height: '90%', padding: '20px' }"
      >
        <div class="share-preview-container">
          <h3 class="preview-title">成绩海报</h3>
          <p class="preview-tip">长按图片保存到相册</p>

          <div class="preview-image-container" ref="shareImageContainer">
            <!-- 分享卡片内容（简洁设计） -->
            <div class="share-card" ref="shareCard">
              <!-- 背景装饰 -->
              <div class="share-bg">
                <div class="share-circle circle-1"></div>
                <div class="share-circle circle-2"></div>
              </div>

              <!-- 顶部 -->
              <div class="share-header">
                <van-icon name="certificate" color="#FFD700" size="48px" />
                <h2 class="share-title">考试结果</h2>
                <p class="share-subtitle">{{ username }} 同学</p>
              </div>

              <!-- 分数 -->
              <div class="share-score">
                <span class="share-score-number">{{ resultData.total_score }}</span>
                <span class="share-score-unit">分</span>
                <div class="share-score-rate">正确率 {{ correctRate }}%</div>
              </div>

              <!-- 考试信息 -->
              <div class="share-info">
                <div class="share-info-item">
                  <span class="share-info-label">试卷：</span>
                  <span class="share-info-value">{{ resultData.exam_title }}</span>
                </div>
                <div class="share-info-item">
                  <span class="share-info-label">用时：</span>
                  <span class="share-info-value">{{ formatDuration(resultData.total_time_used) }}</span>
                </div>
                <div class="share-info-item">
                  <span class="share-info-label">日期：</span>
                  <span class="share-info-value">{{ formatDate(resultData.submit_time) }}</span>
                </div>
              </div>

              <!-- 二维码 -->
              <div class="share-qrcode">
                <div class="qrcode-container" ref="qrcodeContainer"></div>
                <p class="qrcode-text">扫码查看详情</p>
              </div>

              <!-- 底部 -->
              <div class="share-footer">智慧在线教育 · 让学习更高效</div>
            </div>
          </div>

          <div class="preview-actions">
            <van-button
              round
              type="primary"
              size="large"
              @click="saveShareImage"
              :loading="savingImage"
              class="save-button"
            >
              <van-icon name="down" />
              保存到相册
            </van-button>
          </div>
        </div>
      </van-popup>
    </div>

    <!-- 错误状态 -->
    <div class="error-container" v-if="!loading && !resultData">
      <div class="error-content">
        <van-icon name="warning-o" color="#e74c3c" size="60px" />
        <h2 class="error-title">加载失败</h2>
        <p class="error-message">{{ errorMessage || '无法加载考试结果' }}</p>
        <van-button
          round
          type="primary"
          size="large"
          @click="backToHome"
          class="error-button"
        >
          返回首页
        </van-button>
      </div>
    </div>
  </div>
</template>

<script>
import {
  Loading,
  Button,
  Icon,
  Toast,
  ShareSheet,
  Popup,
  NoticeBar
} from 'vant';
import QRCode from 'qrcode';
import html2canvas from 'html2canvas';

export default {
  name: 'ExamResult',
  components: {
    [Loading.name]: Loading,
    [Button.name]: Button,
    [Icon.name]: Icon,
    [ShareSheet.name]: ShareSheet,
    [Popup.name]: Popup
  },
  data() {
    return {
      examRecordId: null,
      loading: true,
      resultData: null,
      errorMessage: '',
      username: '用户',
      showShareSheetDialog: false,
      showSharePreview: false,
      generatingImage: false,
      savingImage: false,
      shareOptions: [
        { name: '生成海报', icon: 'photograph' },
        { name: '保存图片', icon: 'photo' },
        { name: '微信好友', icon: 'wechat' },
        { name: 'QQ好友', icon: 'qq' },
        { name: '复制链接', icon: 'link' },
      ],
    };
  },
  computed: {
    correctCount() {
      if (!this.resultData || !this.resultData.question_results) return 0;
      return this.resultData.question_results.filter((q) => q.is_correct).length;
    },
    correctRate() {
      if (!this.resultData || !this.resultData.question_results.length) return 0;
      return Math.round((this.correctCount / this.resultData.question_results.length) * 100);
    },
    gradeText() {
      if (this.correctRate >= 90) return '优秀';
      if (this.correctRate >= 80) return '良好';
      if (this.correctRate >= 60) return '合格';
      return '加油';
    },
    gradeClass() {
      return {
        'grade-excellent': this.correctRate >= 90,
        'grade-good': this.correctRate >= 80 && this.correctRate < 90,
        'grade-pass': this.correctRate >= 60 && this.correctRate < 80,
        'grade-improve': this.correctRate < 60,
      };
    },
  },
  mounted() {
    this.examRecordId = this.$route.params.exam_record_id || this.$route.query.exam_record_id;
    // 获取用户名
    if (this.$store.state.User && this.$store.state.User.username) {
      this.username = this.$store.state.User.username;
    }
    if (!this.examRecordId) {
      this.errorMessage = '考试记录ID不能为空';
      this.loading = false;
      return;
    }
    this.loadExamResult();
  },
  methods: {
    async loadExamResult() {
      this.loading = true;
      try {
        const response = await this.$axios.get(`/student-exam/exam-result/${this.examRecordId}`);
        if (response.data.success) {
          this.resultData = response.data.data;
        } else {
          this.errorMessage = response.data.message || '加载考试结果失败';
          Toast.fail(this.errorMessage);
        }
      } catch (error) {
        console.error('加载考试结果失败:', error);
        this.errorMessage = '网络错误，请稍后重试';
        Toast.fail(this.errorMessage);
      } finally {
        this.loading = false;
      }
    },
    getGreetingText() {
      const hour = new Date().getHours();
      if (hour < 6) return '深夜好';
      if (hour < 9) return '早上好';
      if (hour < 12) return '上午好';
      if (hour < 14) return '中午好';
      if (hour < 18) return '下午好';
      if (hour < 22) return '晚上好';
      return '夜深了';
    },
    getScoreColor(rate) {
      if (rate >= 90) return '#2ecc71';
      if (rate >= 80) return '#3498db';
      if (rate >= 60) return '#f39c12';
      return '#e74c3c';
    },
    formatDuration(seconds) {
      if (!seconds) return '0秒';
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;
      if (hours > 0) return `${hours}小时${minutes}分钟${secs}秒`;
      if (minutes > 0) return `${minutes}分钟${secs}秒`;
      return `${secs}秒`;
    },
    formatDateTime(dateTime) {
      if (!dateTime) return '';
      try {
        const date = new Date(dateTime);
        if (isNaN(date.getTime())) return dateTime.substring(0, 16);
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}`;
      } catch (error) {
        console.error('日期格式化错误:', error);
        return dateTime;
      }
    },
    formatDate(dateTime) {
      if (!dateTime) return '';
      try {
        const date = new Date(dateTime);
        if (isNaN(date.getTime())) return dateTime.substring(0, 10);
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        return `${year}年${month}月${day}日`;
      } catch (error) {
        console.error('日期格式化错误:', error);
        return dateTime;
      }
    },
    viewExamDetail() {
      this.$router.push({
        path: `/exam-result-detail`,
        query: {
          exam_record_id: this.examRecordId
        },
      });
    },
    showShareSheet() {
      this.showShareSheetDialog = true;
    },
    async onShareSelect(option) {
      this.showShareSheetDialog = false;
      switch (option.name) {
        case '生成海报':
        case '保存图片':
          await this.generateShareImage();
          this.showSharePreview = true;
          break;
        case '微信好友':
          this.shareToWechat();
          break;
        case 'QQ好友':
          this.shareToQQ();
          break;
        case '复制链接':
          this.copyLink();
          break;
      }
    },
    async generateShareImage() {
      this.generatingImage = true;
      try {
        await this.generateQRCode();
        await this.$nextTick();
        // 确保二维码图片加载完成
        const qrImg = this.$refs.qrcodeContainer?.querySelector('img');
        if (qrImg && !qrImg.complete) {
          await new Promise((resolve) => {
            qrImg.onload = resolve;
            qrImg.onerror = resolve;
          });
        }
      } catch (error) {
        console.error('生成分享图片失败:', error);
        Toast.fail('生成分享图片失败');
      } finally {
        this.generatingImage = false;
      }
    },
    async generateQRCode() {
      try {
        if (this.$refs.qrcodeContainer) {
          this.$refs.qrcodeContainer.innerHTML = '';
        }
        const shareUrl = `${window.location.origin}/exam/result/${this.examRecordId}`;
        const qrCodeUrl = await QRCode.toDataURL(shareUrl, {
          width: 120,
          height: 120,
          margin: 1,
          color: {
            dark: '#3498db',
            light: '#ffffff',
          },
        });
        const qrImg = document.createElement('img');
        qrImg.src = qrCodeUrl;
        qrImg.alt = '考试结果二维码';
        qrImg.style.width = '120px';
        qrImg.style.height = '120px';
        if (this.$refs.qrcodeContainer) {
          this.$refs.qrcodeContainer.appendChild(qrImg);
        }
      } catch (error) {
        console.error('生成二维码失败:', error);
        if (this.$refs.qrcodeContainer) {
          this.$refs.qrcodeContainer.innerHTML =
            '<div style="width:120px;height:120px;background:#f0f0f0;display:flex;align-items:center;justify-content:center;color:#999;">二维码</div>';
        }
      }
    },
    async saveShareImage() {
      this.savingImage = true;
      try {
        Toast.loading({
          message: '正在生成图片...',
          forbidClick: true,
          duration: 0,
        });
        const shareCard = this.$refs.shareCard;
        if (!shareCard) throw new Error('分享卡片不存在');
        const canvas = await html2canvas(shareCard, {
          backgroundColor: '#ffffff',
          scale: 3,
          useCORS: true,
          logging: false,
          windowWidth: shareCard.scrollWidth,
          windowHeight: shareCard.scrollHeight,
        });
        const imageUrl = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.href = imageUrl;
        downloadLink.download = `考试结果_${this.resultData.exam_title}_${this.username}.png`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        Toast.clear();
        Toast.success('图片保存成功');
        this.showSharePreview = false;
      } catch (error) {
        console.error('保存图片失败:', error);
        Toast.fail('保存图片失败');
      } finally {
        this.savingImage = false;
      }
    },
    shareToWechat() {
      Toast('请将图片保存后，在微信中发送给好友');
    },
    shareToQQ() {
      Toast('请将图片保存后，在QQ中发送给好友');
    },
    copyLink() {
      const shareUrl = `${window.location.origin}/exam/result/${this.examRecordId}`;
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => Toast.success('链接已复制到剪贴板'))
        .catch(() => {
          // 降级处理
          const input = document.createElement('input');
          input.value = shareUrl;
          document.body.appendChild(input);
          input.select();
          document.execCommand('copy');
          document.body.removeChild(input);
          Toast.success('链接已复制到剪贴板');
        });
    },
    backToExamList() {
      this.$router.push(`/exam-start?exam_id=${this.resultData.exam_id}`);
    },
    backToHome() {
      this.$router.push('/');
    },
  },
};
</script>

<style scoped>
/* 整体页面背景 */
.exam-result-page {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  padding: 20px;
  position: relative;
  overflow-x: hidden;
}

/* 加载状态 */
.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

/* 结果容器 */
.result-container {
  max-width: 600px;
  margin: 0 auto;
  position: relative;
  z-index: 1;
}

/* 顶部装饰 */
.result-decorate {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 0;
  overflow: hidden;
}

.decorate-circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
}

.circle-1 {
  width: 200px;
  height: 200px;
  top: -100px;
  right: -100px;
}

.circle-2 {
  width: 150px;
  height: 150px;
  bottom: 100px;
  left: -75px;
}

.circle-3 {
  width: 100px;
  height: 100px;
  bottom: -50px;
  right: 20%;
}

/* 结果标题 */
.result-header {
  text-align: center;
  margin-bottom: 30px;
  position: relative;
  z-index: 1;
}

.header-icon {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 80px;
  height: 80px;
  margin: 0 auto 20px;
  background: white;
  border-radius: 50%;
  box-shadow: 0 10px 30px rgba(52, 152, 219, 0.3);
  animation: bounce 2s infinite;
}

@keyframes bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

.result-title {
  font-size: 28px;
  font-weight: bold;
  color: white;
  margin: 0 0 10px 0;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

.result-subtitle {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0;
}

/* 总成绩卡片 */
.score-card {
  background: white;
  border-radius: 20px;
  padding: 30px 20px;
  margin-bottom: 20px;
  text-align: center;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  position: relative;
  z-index: 1;
}

.score-circle {
  position: relative;
  width: 140px;
  height: 140px;
  margin: 0 auto 20px;
}

.circle-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.score-value {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
}

.score-number {
  font-size: 40px;
  font-weight: bold;
  color: #3498db;
  line-height: 1;
}

.score-unit {
  font-size: 18px;
  color: #7f8c8d;
  margin-top: 5px;
}

.score-info {
  text-align: center;
}

.score-label {
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 5px 0;
}

.correct-rate {
  font-size: 16px;
  color: #3498db;
  font-weight: 500;
  margin: 0;
}

.score-grade-tag {
  display: inline-block;
  margin-top: 15px;
  padding: 6px 20px;
  border-radius: 30px;
  font-size: 14px;
  font-weight: 600;
  color: white;
}

.grade-excellent {
  background: #2ecc71;
}
.grade-good {
  background: #3498db;
}
.grade-pass {
  background: #f39c12;
}
.grade-improve {
  background: #e74c3c;
}

/* 考试信息卡片 */
.info-card {
  background: white;
  border-radius: 20px;
  padding: 25px;
  margin-bottom: 20px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 20px 0;
  display: flex;
  align-items: center;
}

.card-title::before {
  content: '';
  display: block;
  width: 4px;
  height: 18px;
  background: #3498db;
  border-radius: 2px;
  margin-right: 10px;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.info-content {
  flex: 1;
}

.info-label {
  font-size: 12px;
  color: #7f8c8d;
  margin: 0 0 2px 0;
}

.info-value {
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
  margin: 0;
  word-break: break-all;
}

/* 成绩分布卡片 */
.distribution-card {
  background: white;
  border-radius: 20px;
  padding: 25px;
  margin-bottom: 20px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.distribution-bars {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  height: 120px;
  margin: 0 0 10px 0;
  padding: 0 10px;
  position: relative;
  margin-top: 30px;
}

.distribution-bars::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: #e0e0e0;
}

.bar-item {
  flex: 1;
  margin: 0 5px;
  min-height: 20px;
  border-radius: 4px 4px 0 0;
  position: relative;
  transition: transform 0.3s ease;
  cursor: pointer;
}

.bar-item.correct-bar {
  background: linear-gradient(to top, #2ecc71, #27ae60);
}

.bar-item.wrong-bar {
  background: linear-gradient(to top, #e74c3c, #c0392b);
}

.bar-item:hover {
  transform: scale(1.05);
}

.bar-value {
  position: absolute;
  top: -25px;
  left: 0;
  right: 0;
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  color: #2c3e50;
}

.bar-labels {
  display: flex;
  justify-content: space-between;
  padding: 0 10px;
  margin-bottom: 20px;
}

.bar-label {
  flex: 1;
  text-align: center;
  font-size: 12px;
  color: #7f8c8d;
  margin: 0 5px;
}

.distribution-legend {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-top: 10px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #7f8c8d;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

.correct-legend {
  background: linear-gradient(135deg, #2ecc71, #27ae60);
}

.wrong-legend {
  background: linear-gradient(135deg, #e74c3c, #c0392b);
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 20px;
}

.action-button {
  width: 100%;
  height: 50px;
  font-size: 16px;
  font-weight: 600;
  transition: all 0.3s ease;
}

.action-button:active {
  transform: scale(0.98);
}

.detail-button {
  background: linear-gradient(135deg, #3498db, #2ecc71);
  border: none;
  box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3);
}

.detail-button .van-icon {
  margin-right: 8px;
}

.share-button {
  background: linear-gradient(135deg, #2ecc71, #27ae60);
  border: none;
  box-shadow: 0 4px 15px rgba(46, 204, 113, 0.3);
}

.share-button .van-icon {
  margin-right: 8px;
}

.back-button {
  border-color: #7f8c8d;
  color: #7f8c8d;
}

.back-button .van-icon {
  margin-right: 8px;
}

/* 提示信息 */
.result-tips {
  background: rgba(255, 255, 255, 0.9);
  border-radius: 12px;
  padding: 15px;
  font-size: 12px;
  color: #5d6d7e;
  line-height: 1.5;
  margin-bottom: 20px;
}

.result-tips p {
  margin: 0 0 8px 0;
  display: flex;
  align-items: flex-start;
}

.result-tips p:last-child {
  margin-bottom: 0;
}

.result-tips .van-icon {
  margin-right: 8px;
  flex-shrink: 0;
  margin-top: 1px;
}

/* 分享预览 */
.share-preview-container {
  padding: 20px;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.preview-title {
  font-size: 20px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 10px 0;
  text-align: center;
}

.preview-tip {
  font-size: 14px;
  color: #7f8c8d;
  text-align: center;
  margin: 0 0 20px 0;
}

.preview-image-container {
  flex: 1;
  overflow: auto;
  background: #f9fafb;
  border-radius: 12px;
  margin-bottom: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: center;
  padding: 20px;
}

/* 分享卡片（简洁版） */
.share-card {
  width: 340px;
  padding: 30px 20px;
  background: white;
  border-radius: 24px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
  position: relative;
  overflow: hidden;
}

.share-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 0;
  overflow: hidden;
}

.share-circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(52, 152, 219, 0.05);
}

.share-circle.circle-1 {
  width: 200px;
  height: 200px;
  top: -100px;
  right: -100px;
}

.share-circle.circle-2 {
  width: 150px;
  height: 150px;
  bottom: -75px;
  left: -75px;
}

.share-header {
  text-align: center;
  margin-bottom: 20px;
  position: relative;
  z-index: 1;
}

.share-title {
  font-size: 26px;
  font-weight: bold;
  color: #2c3e50;
  margin: 10px 0 5px;
}

.share-subtitle {
  font-size: 14px;
  color: #7f8c8d;
  margin: 0;
}

.share-score {
  text-align: center;
  margin: 20px 0;
  position: relative;
  z-index: 1;
}

.share-score-number {
  font-size: 52px;
  font-weight: bold;
  color: #3498db;
  line-height: 1;
}

.share-score-unit {
  font-size: 20px;
  color: #7f8c8d;
  margin-left: 4px;
}

.share-score-rate {
  font-size: 16px;
  color: #2ecc71;
  margin-top: 5px;
}

.share-info {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 15px;
  margin: 20px 0;
  text-align: left;
  position: relative;
  z-index: 1;
}

.share-info-item {
  display: flex;
  margin-bottom: 8px;
  font-size: 14px;
}

.share-info-item:last-child {
  margin-bottom: 0;
}

.share-info-label {
  color: #7f8c8d;
  min-width: 60px;
}

.share-info-value {
  color: #2c3e50;
  font-weight: 500;
  flex: 1;
  word-break: break-word;
}

.share-qrcode {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 20px 0;
  position: relative;
  z-index: 1;
}

.qrcode-container {
  width: 120px;
  height: 120px;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 5px;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qrcode-container img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.qrcode-text {
  font-size: 12px;
  color: #7f8c8d;
  margin: 0;
}

.share-footer {
  text-align: center;
  font-size: 12px;
  color: #95a5a6;
  border-top: 1px solid #ecf0f1;
  padding-top: 15px;
  position: relative;
  z-index: 1;
}

.preview-actions {
  padding: 20px 0;
}

.save-button {
  width: 100%;
  height: 50px;
  font-size: 16px;
  font-weight: 600;
  background: linear-gradient(135deg, #3498db, #2ecc71);
  border: none;
  box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3);
}

.save-button .van-icon {
  margin-right: 8px;
}

/* 错误状态 */
.error-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  padding: 20px;
}

.error-content {
  text-align: center;
  background: white;
  border-radius: 20px;
  padding: 40px 30px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  max-width: 400px;
  width: 100%;
}

.error-title {
  font-size: 24px;
  font-weight: bold;
  color: #2c3e50;
  margin: 20px 0 10px 0;
}

.error-message {
  font-size: 16px;
  color: #7f8c8d;
  margin: 0 0 30px 0;
  line-height: 1.5;
}

.error-button {
  width: 100%;
  height: 50px;
  font-size: 16px;
  font-weight: 600;
  background: linear-gradient(135deg, #3498db, #2ecc71);
  border: none;
  box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3);
}

/* 响应式 */
@media (max-width: 480px) {
  .exam-result-page {
    padding: 15px;
  }

  .result-title {
    font-size: 24px;
  }

  .score-card,
  .info-card,
  .distribution-card {
    padding: 20px;
  }

  .info-grid {
    grid-template-columns: 1fr;
    gap: 15px;
  }

  .action-button {
    height: 48px;
    font-size: 15px;
  }
}

@media (max-width: 360px) {
  .exam-result-page {
    padding: 10px;
  }

  .result-title {
    font-size: 22px;
  }

  .header-icon {
    width: 70px;
    height: 70px;
  }

  .score-card,
  .info-card,
  .distribution-card {
    padding: 15px;
  }

  .score-number {
    font-size: 36px;
  }
}
</style>