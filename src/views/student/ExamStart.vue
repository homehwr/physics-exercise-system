<template>
  <div class="exam-start-page">
    <!-- 顶部导航栏 -->
    <van-nav-bar
      :title="examData?.title || '试卷详情'"
      left-text="返回"
      left-arrow
      @click-left="back"
      class="app-nav-bar"
    />

    <!-- 加载骨架屏 -->
    <div class="skeleton-container" v-if="loading">
      <div class="skeleton-header">
        <van-skeleton title :row="2" />
      </div>
      <div class="skeleton-stats">
        <van-skeleton title :row="2" />
      </div>
      <div class="skeleton-info">
        <van-skeleton title :row="4" />
      </div>
      <div class="skeleton-button">
        <van-skeleton title :row="1" />
      </div>
    </div>
    
    <!-- 试卷信息卡片 -->
    <div class="exam-info-card" v-else-if="examData">
      <!-- 试卷标题区域 -->
      <div class="exam-header">
        <div class="exam-title-wrapper">
          <h1 class="exam-title">{{ examData.title }}</h1>
          <van-tag 
            :type="getExamStatusTagType(examData.status)" 
            size="medium"
            class="status-tag"
          >
            {{ examData.status_display }}
          </van-tag>
        </div>
        <p class="exam-description" v-if="examData.description">
          {{ examData.description }}
        </p>
        <p style="text-align: right; font-size: xx-small; margin-top: 8px; color: #7f8c8d;">
          答题人：{{ $store.state.User.username }}
        </p>
      </div>
      
      <!-- 历史答题记录统计 -->
      <div class="history-summary-card" v-if="historyData?.history_records?.length > 0">
        <div class="summary-header">
          <van-icon name="bar-chart-o" color="#3498db" size="20px" />
          <h3 class="summary-title">我的答题记录</h3>
        </div>
        
        <div class="summary-stats">
          <div class="stat-item">
            <div class="stat-value">{{ historyData.attempt_count }}</div>
            <div class="stat-label">答题次数</div>
          </div>
          <div class="stat-item best-score">
            <div class="stat-value">{{ historyData.best_score }}</div>
            <div class="stat-label">最佳成绩</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ historyData.average_score }}</div>
            <div class="stat-label">平均分</div>
          </div>
        </div>
        
        <div class="attempts-info" v-if="!historyData.allow_multiple_attempts && historyData.attempt_count > 0">
          <van-icon name="info-o" color="#f39c12" size="14px" />
          <span>此试卷不允许多次答题，您已使用{{ historyData.attempt_count }}次机会</span>
        </div>
        
        <div class="attempts-info" v-else-if="historyData.allow_multiple_attempts">
          <van-icon name="info-o" color="#2ecc71" size="14px" />
          <span>此试卷允许多次答题，您可以继续尝试</span>
        </div>
      </div>
      
      <!-- 历史答题记录列表 -->
      <div class="history-records-section" v-if="historyData?.history_records?.length > 0">
        <div class="section-header">
          <h3 class="section-title">历史答题记录</h3>
          <span class="records-count">{{ historyData.history_records.length }} 条记录</span>
        </div>
        
        <div class="history-list">
          <div 
            v-for="record in historyData.history_records" 
            :key="record.exam_record_id"
            class="history-record-card"
            :class="{
              'best-record': record.is_best_score,
              'latest-record': record.is_latest
            }"
            @click="viewExamResult(record)"
          >
            <div class="record-header">
              <div class="record-meta">
                <van-tag 
                  :type="getStatusTagType(record.status)" 
                  size="mini"
                  class="status-tag"
                >
                  {{ record.status_display }}
                </van-tag>
                <span class="review-status">{{ record.review_status }}</span>
              </div>
              <div class="record-time">
                <span class="submit-time">{{ formatDateTime(record.submit_time) || '未提交' }}</span>
              </div>
            </div>
            
            <div class="record-content">
              <div class="score-section">
                <div class="score-display">
                  <span class="score-value">{{ record.total_score }}</span>
                  <span class="score-divider">/</span>
                  <span class="total-score">{{ record.exam_total_score }}</span>
                </div>
                <div class="score-percentage">
                  <van-tag 
                    :type="getScoreTagType(record.score_percentage)" 
                    size="mini"
                    class="score-tag"
                  >
                    {{ record.score_percentage }}%
                  </van-tag>
                  <span class="score-level">{{ record.score_level }}</span>
                </div>
              </div>
              
              <div class="record-stats">
                <div class="stat-item">
                  <van-icon name="clock-o" size="12px" color="#7f8c8d" />
                  <span class="stat-text">{{ formatDuration(record.total_time_used) }}</span>
                </div>
                <div class="stat-item">
                  <van-icon name="completed" size="12px" color="#7f8c8d" />
                  <span class="stat-text">{{ record.answered_questions }}/{{ record.total_questions }}</span>
                </div>
              </div>
              
              <div class="record-badges">
                <van-tag v-if="record.is_best_score" type="success" size="mini" plain>
                  最佳成绩
                </van-tag>
                <van-tag v-if="record.is_latest" type="primary" size="mini" plain>
                  最新答题
                </van-tag>
              </div>
            </div>
            
            <div class="record-actions">
              <van-button 
                size="mini" 
                type="primary" 
                plain
                @click.stop="viewExamResult(record)"
                class="view-btn"
              >
                查看详情
              </van-button>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 首次答题提示 -->
      <div class="first-attempt-card" v-else-if="historyData && historyData.history_records?.length === 0">
        <div class="first-attempt-content">
          <van-icon name="edit" color="#3498db" size="40px" />
          <h3 class="first-attempt-title">首次答题</h3>
          <p class="first-attempt-desc">您还未参加过此试卷的答题，点击下方按钮开始答题</p>
        </div>
      </div>
      
      <!-- 基本信息网格 -->
      <div class="basic-info-grid">
        <div class="info-item">
          <div class="info-icon total-questions">
            <van-icon name="description" size="20px" />
          </div>
          <div class="info-content">
            <div class="info-value">{{ examData.question_count || 0 }}</div>
            <div class="info-label">题目数量</div>
          </div>
        </div>
        
        <div class="info-item">
          <div class="info-icon total-score">
            <van-icon name="star-o" size="20px" />
          </div>
          <div class="info-content">
            <div class="info-value">{{ examData.total_score || 0 }}</div>
            <div class="info-label">总分</div>
          </div>
        </div>
        
        <div class="info-item">
          <div class="info-icon time-limit">
            <van-icon name="clock-o" size="20px" />
          </div>
          <div class="info-content">
            <div class="info-value" v-if="examData.time_limit > 0">
              {{ examData.time_limit }}分钟
            </div>
            <div class="info-value" v-else>不限时</div>
            <div class="info-label">时间限制</div>
          </div>
        </div>
        
        <div class="info-item" v-if="examData.participation_count !== undefined">
          <div class="info-icon participants">
            <van-icon name="friends-o" size="20px" />
          </div>
          <div class="info-content">
            <div class="info-value">{{ examData.participation_count || 0 }}</div>
            <div class="info-label">已参与</div>
          </div>
        </div>
      </div>
      
      <!-- 详细信息卡片 -->
      <div class="detail-info-section">
        <!-- 考试时间信息 -->
        <div class="info-section" v-if="examData.start_time || examData.end_time">
          <h3 class="section-title">
            <van-icon name="clock" color="#3498db" size="16px" />
            <span>考试时间</span>
          </h3>
          <div class="time-info">
            <div class="time-item" v-if="examData.start_time">
              <div class="time-label">开始时间</div>
              <div class="time-value">{{ formatDateTime(examData.start_time) }}</div>
            </div>
            <div class="time-item" v-if="examData.end_time">
              <div class="time-label">结束时间</div>
              <div class="time-value">{{ formatDateTime(examData.end_time) }}</div>
            </div>
            <div class="time-item" v-if="examData.time_status === 'ongoing' && examData.time_remaining">
              <div class="time-label">剩余时间</div>
              <div class="time-value" style="color: #e74c3c; font-weight: bold;">
                {{ formatTimeRemaining(examData.time_remaining) }}
              </div>
            </div>
            <div class="time-item" v-if="examData.time_status === 'waiting' && examData.time_remaining_start">
              <div class="time-label">距离开始</div>
              <div class="time-value" style="color: #f39c12; font-weight: bold;">
                {{ formatTimeRemaining(examData.time_remaining_start) }}
              </div>
            </div>
            <div class="time-item" v-if="examData.total_duration">
              <div class="time-label">考试时长</div>
              <div class="time-value">{{ examData.total_duration }}分钟</div>
            </div>
          </div>
        </div>
        
        <!-- 考试规则 -->
        <div class="info-section">
          <h3 class="section-title">
            <van-icon name="setting-o" color="#3498db" size="16px" />
            <span>考试规则</span>
          </h3>
          <div class="rules-list">
            <div class="rule-item" v-if="examData.is_random_order">
              <van-icon name="passed" color="#2ecc71" />
              <span>题目随机排序</span>
            </div>
            <div class="rule-item" v-if="examData.is_answer_visible">
              <van-icon name="passed" color="#2ecc71" />
              <span>答题后可见答案</span>
            </div>
            <div class="rule-item" v-if="examData.is_score_visible">
              <van-icon name="passed" color="#2ecc71" />
              <span>答题后可见分数</span>
            </div>
            <div class="rule-item" v-if="examData.allow_multiple_attempts">
              <van-icon name="passed" color="#2ecc71" />
              <span>允许多次答题</span>
            </div>
            <div class="rule-item" v-if="examData.exam_mode">
              <van-icon name="passed" color="#2ecc71" />
              <span>考试模式：{{ getExamModeText(examData.exam_mode) }}</span>
            </div>
          </div>
        </div>
        
        <!-- 统计信息 -->
        <div class="info-section" v-if="examData.exam_count > 0">
          <h3 class="section-title">
            <van-icon name="chart-trending-o" color="#3498db" size="16px" />
            <span>考试统计</span>
          </h3>
          <div class="stats-info">
            <div class="stat-item">
              <div class="stat-label">参与人次</div>
              <div class="stat-value">{{ examData.exam_count }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">平均分</div>
              <div class="stat-value">{{ examData.average_score?.toFixed(1) || '0.0' }}</div>
            </div>
          </div>
        </div>
        
        <!-- 创建者信息 -->
        <div class="info-section">
          <h3 class="section-title">
            <van-icon name="user-o" color="#3498db" size="16px" />
            <span>创建者</span>
          </h3>
          <div class="creator-info">
            <van-image
              round
              width="40px"
              height="40px"
              :src="getCreatorAvatar(examData)"
              class="creator-avatar"
            />
            <div class="creator-details">
              <div class="creator-name">{{ examData.creator_name }}</div>
              <div class="create-time" v-if="examData.created_at">
                创建于{{ formatCreateTime(examData.created_at) }}
              </div>
              <div class="create-time" v-if="examData.published_at">
                发布于{{ formatCreateTime(examData.published_at) }}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 重要提示 -->
      <div class="important-notice" v-if="canStartExam && (!historyData || historyData.history_records?.length === 0)">
        <van-icon name="info-o" color="#f39c12" size="16px" />
        <div class="notice-content">
          <h4>重要提示</h4>
          <p>请确保网络环境稳定，答题过程中不要刷新页面或关闭浏览器</p>
          <p>系统会自动保存您的答题进度</p>
          <p>一旦开始答题，退出后倒计时不会停止</p>
          <p v-if="examData.time_limit > 0">请在{{ examData.time_limit }}分钟内完成答题</p>
        </div>
      </div>
      
      <!-- 不可开始提示 -->
      <div class="warning-notice" v-else-if="examData && examData.accessible_message && (!historyData || historyData.history_records?.length === 0)">
        <van-icon name="warning-o" color="#e74c3c" size="16px" />
        <div class="notice-content">
          <h4>无法开始答题</h4>
          <p>{{ examData.accessible_message }}</p>
          <p v-if="examData.time_status === 'waiting' && examData.start_time">
            考试将于 {{ formatDateTime(examData.start_time) }} 开始
          </p>
          <p v-if="examData.time_status === 'ended' && examData.end_time">
            考试已于 {{ formatDateTime(examData.end_time) }} 结束
          </p>
          <p v-if="examData.status === 0">试卷尚未发布，请联系老师</p>
          <p v-if="examData.status === 2">试卷已结束，无法再次参加</p>
        </div>
      </div>
    </div>
    
    <!-- 错误状态 -->
    <div class="error-state" v-else-if="errorMessage">
      <div class="error-content">
        <van-icon name="warning-o" size="48px" color="#e74c3c" />
        <p class="error-text">{{ errorMessage }}</p>
        <div class="error-actions">
          <van-button 
            type="default" 
            size="small" 
            @click="$router.go(-1)"
            class="error-button"
          >
            返回
          </van-button>
          <van-button 
            type="primary" 
            size="small" 
            @click="fetchExamInfo"
            class="error-button"
          >
            重试
          </van-button>
        </div>
      </div>
    </div>
    
    <!-- 开始答题按钮 -->
    <div class="start-button-container" v-if="examData && !loading">
      <van-button 
        round 
        type="primary" 
        size="large" 
        :disabled="!canStartExam"
        @click="startExam"
        class="start-button"
        :loading="startingExam"
      >
        {{ startButtonText }}
      </van-button>
      
      <!-- 禁用原因提示 -->
      <p class="disabled-reason" v-if="!canStartExam && examData.accessible_message">
        {{ examData.accessible_message }}
      </p>
      
      <!-- 等待考试开始倒计时 -->
      <div class="countdown-timer" v-if="examData.time_status === 'waiting' && examData.time_remaining_start">
        <van-count-down :time="examData.time_remaining_start * 1000" @finish="onCountdownFinish">
          <template #default="timeData">
            <span class="countdown-text">考试开始倒计时：</span>
            <span class="countdown-number">{{ timeData.days }}天</span>
            <span class="countdown-number">{{ timeData.hours }}时</span>
            <span class="countdown-number">{{ timeData.minutes }}分</span>
            <span class="countdown-number">{{ timeData.seconds }}秒</span>
          </template>
        </van-count-down>
      </div>
    </div>
  </div>
</template>

<script>
import { 
  NavBar, 
  Icon, 
  Tag, 
  Button, 
  Loading, 
  Image,
  Toast,
  Skeleton,
  CountDown
} from 'vant';
import dayjs from 'dayjs';

export default {
  components: {
    [NavBar.name]: NavBar,
    [Icon.name]: Icon,
    [Tag.name]: Tag,
    [Button.name]: Button,
    [Loading.name]: Loading,
    [Image.name]: Image,
    [Skeleton.name]: Skeleton,
    [CountDown.name]: CountDown
  },
  data() {
    return {
      examId: null,
      examData: null,
      loading: true,
      errorMessage: '',
      startingExam: false,
      canStartExam: false,
      startButtonText: '开始答题',
      examRecordId: null,
      historyData: null, // 存储历史答题记录
      existingExamData: null, // 存储已存在但未完成的考试数据
    };
  },
  computed: {
    examStatusText() {
      if (!this.examData) return '';
      const statusMap = {
        0: '草稿',
        1: '已发布',
        2: '已结束'
      };
      return statusMap[this.examData.status] || '未知';
    }
  },
  mounted() {
    if (!localStorage.getItem('token')){
      this.$message.warning("未获取到用户信息，请重新登录！");
      const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
      // 跳转到登录页，并附上要返回的地址
      this.$router.replace(`/login?returnUrl=${returnUrl}`);
      return;
    }
    window.scrollTo(0, 0);
    // 从路由获取试卷ID
    this.examId = this.$route.params.exam_id || this.$route.query.exam_id;
    
    if (!this.examId) {
      this.errorMessage = '试卷ID不能为空';
      this.loading = false;
      return;
    }
    
    this.fetchExamInfo();
  },
  methods: {
    async fetchExamInfo() {
      this.loading = true;
      this.errorMessage = '';
      this.examData = null;
      this.historyData = null;
      this.existingExamData = null;
      
      try {
        // 1. 获取试卷基本信息
        const basicInfoResponse = await this.$axios.get(`/exam/basic-info/${this.examId}`);
        
        if (!basicInfoResponse.data.success) {
          this.errorMessage = basicInfoResponse.data.message || '获取试卷信息失败';
          Toast.fail(this.errorMessage);
          this.loading = false;
          return;
        }
        
        this.examData = basicInfoResponse.data.data;
        
        // 检查试卷状态
        this.checkExamStatus();
        
        // 2. 获取历史答题记录
        try {
          const historyResponse = await this.$axios.get(`/student-exam/exam-history/${this.examId}`);
          
          if (historyResponse.data.success) {
            this.historyData = historyResponse.data.data;
            
            // 根据历史记录和试卷设置判断是否可以开始新考试
            if (this.historyData && this.historyData.history_records.length > 0) {
              // 如果有历史记录
              this.canStartExam = this.historyData.can_start_new && this.canStartExam;
              
              if (!this.historyData.allow_multiple_attempts && this.historyData.attempt_count > 0) {
                this.startButtonText = '已答题';
              } else if (this.historyData.allow_multiple_attempts && this.canStartExam) {
                this.startButtonText = '再次答题';
              }
            }
          }
        } catch (historyError) {
          console.log('获取历史记录失败，可能是接口不存在，使用旧逻辑:', historyError);
          // 如果新接口不存在，使用旧的逻辑
          await this.checkCompletedExam();
        }
        
        // 3. 关键修改：无论是否有历史记录，只要可以开始考试，就尝试获取考试记录
        if (this.canStartExam) {
          await this.startExamCheck();
        }
        
      } catch (error) {
        console.error('获取试卷信息失败:', error);
        this.errorMessage = '网络错误，请稍后重试';
        Toast.fail('网络错误，请检查网络连接');
      } finally {
        this.loading = false;
      }
    },
    
    async checkCompletedExam() {
      // 旧的检查已完成考试逻辑
      const checkCompletedRequest = {
        exam_id: this.examId,
        account: this.$store.state.User.account
      };
      
      const checkCompletedResponse = await this.$axios.post('/student-exam/check-completed-exam', checkCompletedRequest);
      
      if (checkCompletedResponse.data.success) {
        if (checkCompletedResponse.data.data?.has_completed_exam) {
          // 有已完成的考试记录
          this.historyData = {
            history_records: [{
              exam_record_id: checkCompletedResponse.data.data.exam_record_id,
              ...checkCompletedResponse.data.data
            }],
            best_score: checkCompletedResponse.data.data.best_score || checkCompletedResponse.data.data.total_score,
            average_score: checkCompletedResponse.data.data.total_score,
            attempt_count: checkCompletedResponse.data.data.total_attempts || 1,
            allow_multiple_attempts: checkCompletedResponse.data.data.allow_multiple_attempts,
            can_start_new: checkCompletedResponse.data.data.can_start_new
          };
          
          // 如果有已完成考试，不能开始新考试
          this.canStartExam = false;
          this.startButtonText = '考试已完成';
        }
      }
    },
    
    async startExamCheck() {
      try {
        const startExamRequest = {
          exam_id: this.examId,
          account: this.$store.state.User.account
        };
        
        const startExamResponse = await this.$axios.post('/student-exam/start-exam', startExamRequest);
        
        if (startExamResponse.data.success) {
          this.existingExamData = startExamResponse.data.data;
          
          // 关键修改：确保 exam_record_id 存在
          if (this.existingExamData.exam_record_id) {
            this.examRecordId = this.existingExamData.exam_record_id;
          } else if (this.existingExamData.examRecordId) {
            // 兼容不同的命名风格
            this.examRecordId = this.existingExamData.examRecordId;
          } else {
            console.error('考试记录ID为空:', this.existingExamData);
            Toast.fail('考试记录创建失败，请重试');
            return;
          }
          
          console.log('考试记录信息:', this.existingExamData, 'examRecordId:', this.examRecordId);
          
          // 如果已经有进行中的考试，但还没有开始（status=0），可以开始
          if (this.existingExamData.has_started === false) {
            this.canStartExam = true;
            this.startButtonText = '开始答题';
          } else if (this.existingExamData.has_started === true) {
            // 如果已经开始，但未完成，可以继续
            this.canStartExam = true;
            this.startButtonText = '继续答题';
          }
          
          // 检查是否已经完成
          if (this.existingExamData.exam_completed) {
            this.canStartExam = false;
            this.startButtonText = '考试已完成';
          }
        } else {
          Toast.fail(startExamResponse.data.message || '开始考试失败');
        }
      } catch (error) {
        console.error('开始考试检查失败:', error);
        Toast.fail('开始考试检查失败，请重试');
      }
    },
    
    checkExamStatus() {
      if (!this.examData) {
        this.canStartExam = false;
        this.startButtonText = '无法开始答题';
        return;
      }
      
      // 根据试卷状态和可访问性判断是否可以开始答题
      const { status, accessible, time_status } = this.examData;
      
      // 试卷状态检查：0=草稿，1=已发布，2=已结束
      if (status === 0) {
        // 草稿状态不能答题
        this.canStartExam = false;
        this.startButtonText = '试卷未发布';
        return;
      }
      
      if (status === 2) {
        // 已结束状态不能答题
        this.canStartExam = false;
        this.startButtonText = '试卷已结束';
        return;
      }
      
      // 时间状态检查
      if (time_status === 'waiting') {
        this.canStartExam = false;
        this.startButtonText = '等待开始';
      } else if (time_status === 'ongoing' || time_status === 'available' || time_status === 'unlimited') {
        this.canStartExam = accessible === true;
        this.startButtonText = this.canStartExam ? '开始答题' : '无法开始';
      } else if (time_status === 'ended') {
        this.canStartExam = false;
        this.startButtonText = '考试已结束';
      } else {
        this.canStartExam = false;
        this.startButtonText = '未知状态';
      }
    },
    
    async startExam() {
      if (!this.canStartExam) {
        Toast(this.examData?.accessible_message || '当前无法开始答题');
        return;
      }
      
      this.startingExam = true;
      
      try {
        // 如果考试记录存在但未开始，调用begin-exam接口
        if (this.existingExamData && this.existingExamData.has_started === false) {
          await this.$axios.post(`/student-exam/begin-exam?exam_record_id=${this.examRecordId}`);
        }
        
        // 跳转到答题页面
        this.$router.push({
          path: `/exam-question-show`,
          query: {
            title: this.examData.title,
            exam_record_id: this.examRecordId,
            exam_id: this.examId
          }
        });
      } catch (error) {
        console.error('开始考试失败:', error);
        Toast.fail('开始考试失败，请重试');
      } finally {
        this.startingExam = false;
      }
    },
    
    // 查看考试结果
    viewExamResult(record) {
      if (record && record.exam_record_id) {
        this.$router.push({
          path: `/exam-result-detail`,
          query: {
            exam_record_id: record.exam_record_id
          }
        });
      }
    },
    
    onCountdownFinish() {
      // 倒计时结束，重新获取试卷信息
      Toast('考试即将开始，请刷新页面');
      this.fetchExamInfo();
    },
    
    formatDateTime(timestamp) {
      if (!timestamp) return '--';
      return dayjs(timestamp).format('YYYY-MM-DD HH:mm');
    },
    
    formatDuration(seconds) {
      if (!seconds) return '0秒';
      
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;
      
      if (hours > 0) {
        return `${hours}小时${minutes}分${secs}秒`;
      } else if (minutes > 0) {
        return `${minutes}分${secs}秒`;
      } else {
        return `${secs}秒`;
      }
    },
    
    formatTimeRemaining(seconds) {
      if (!seconds || seconds <= 0) return '--';
      
      const days = Math.floor(seconds / (24 * 3600));
      const hours = Math.floor((seconds % (24 * 3600)) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;
      
      if (days > 0) {
        return `${days}天${hours}小时`;
      } else if (hours > 0) {
        return `${hours}小时${minutes}分钟`;
      } else if (minutes > 0) {
        return `${minutes}分钟${secs}秒`;
      } else {
        return `${secs}秒`;
      }
    },
    
    formatCreateTime(timestamp) {
      if (!timestamp) return '';
      return dayjs(timestamp).format('YYYY年MM月DD日 HH:mm');
    },
    
    getExamStatusTagType(status) {
      const statusMap = {
        0: 'warning',   // 草稿
        1: 'success',   // 已发布
        2: 'danger'     // 已结束
      };
      return statusMap[status] || 'default';
    },
    
    getStatusTagType(status) {
      const statusMap = {
        0: 'default',   // 未开始
        1: 'primary',   // 进行中
        2: 'warning',   // 已交卷
        3: 'success',   // 已批改
        4: 'danger'     // 超时交卷
      };
      return statusMap[status] || 'default';
    },
    
    getScoreTagType(percentage) {
      if (percentage >= 90) return 'success';
      if (percentage >= 80) return 'primary';
      if (percentage >= 60) return 'warning';
      return 'danger';
    },
    
    getStatusIcon(status) {
      const iconMap = {
        0: 'clock-o',   // 草稿
        1: 'passed',    // 已发布
        2: 'warning-o'  // 已结束
      };
      return iconMap[status] || 'info-o';
    },
    
    getStatusColor(status) {
      const colorMap = {
        0: '#f39c12',   // 草稿 - 橙色
        1: '#2ecc71',   // 已发布 - 绿色
        2: '#e74c3c'    // 已结束 - 红色
      };
      return colorMap[status] || '#95a5a6';
    },
    
    getExamModeText(mode) {
      const modeMap = {
        1: '练习模式',
        2: '考试模式',
        3: '竞赛模式'
      };
      return modeMap[mode] || '普通模式';
    },
    
    getCreatorAvatar(name) {
      if (name.creator_head_img){
        return name.creator_head_img
      }
      // 使用默认头像，实际项目中可以根据实际情况处理
      return `https://api.multiavatar.com/${encodeURIComponent(name || 'teacher')}.png`;
    },

    back(){
        this.$router.replace(`/`)
    }
  }
};
</script>

<style scoped>
/* 顶部导航栏 */
.app-nav-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  width: 100%;
  background: linear-gradient(135deg, #3498db 0%, #2ecc71 100%);
  z-index: 1000;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.app-nav-bar /deep/ .van-nav-bar__title,
.app-nav-bar /deep/ .van-nav-bar__text,
.app-nav-bar /deep/ .van-icon {
  color: white !important;
}

.exam-start-page {
  background: linear-gradient(135deg, #f5f7fa 0%, #e4edf9 100%);
  min-height: 100vh;
  padding: 16px;
  padding-bottom: 120px;
}

/* 顶部导航栏样式 */
.van-nav-bar {
  background: linear-gradient(135deg, #3498db 0%, #2ecc71 100%) !important;
}

.van-nav-bar__title {
  color: white !important;
  font-weight: 500;
}

.van-nav-bar__text,
.van-nav-bar .van-icon {
  color: white !important;
}

/* 骨架屏样式 */
.skeleton-container {
  padding-top: 10px;
}

.skeleton-header,
.skeleton-stats,
.skeleton-info,
.skeleton-button {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
}

/* 试卷信息卡片 */
.exam-info-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-top: 45px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
}

/* 历史答题记录统计 */
.history-summary-card {
  background: linear-gradient(135deg, #f8f9fa 0%, #e8f4fd 100%);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  border: 1px solid rgba(52, 152, 219, 0.2);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.summary-header {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
}

.summary-title {
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 0 10px;
}

.summary-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-bottom: 15px;
}

.stat-item {
  text-align: center;
  padding: 12px 8px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

.stat-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.stat-item.best-score {
  background: linear-gradient(135deg, rgba(46, 204, 113, 0.1), rgba(52, 152, 219, 0.1));
  border: 1px solid rgba(46, 204, 113, 0.2);
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #3498db;
  line-height: 1.2;
  margin-bottom: 4px;
}

.stat-item.best-score .stat-value {
  color: #2ecc71;
}

.stat-label {
  font-size: 12px;
  color: #7f8c8d;
}

.attempts-info {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #7f8c8d;
  padding: 8px;
  background: rgba(243, 156, 18, 0.05);
  border-radius: 6px;
  margin-top: 10px;
}

.attempts-info .van-icon {
  margin-right: 6px;
}

/* 历史答题记录列表 */
.history-records-section {
  margin-bottom: 20px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 1px solid #f0f0f0;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0;
}

.records-count {
  font-size: 12px;
  color: #7f8c8d;
  background: rgba(52, 152, 219, 0.1);
  padding: 4px 8px;
  border-radius: 12px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
  padding-right: 5px;
}

.history-record-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}

/* 为历史记录卡片内部的 stat-item 添加特定选择器，避免样式冲突 */
.history-record-card .stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0; /* 移除可能的内边距 */
  background: none; /* 移除可能的后台色 */
  box-shadow: none; /* 移除可能的阴影 */
  margin: 0; /* 确保外边距为0 */
}

.history-record-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.history-record-card::after {
  content: '';
  display: table; /* 或 'block' */
  clear: both;
}

.history-record-card.best-record {
  border: 2px solid #2ecc71;
  background: linear-gradient(135deg, rgba(46, 204, 113, 0.05), white);
}

.history-record-card.best-record::before {
  content: '最佳成绩';
  position: absolute;
  top: 0;
  right: 0;
  background: #2ecc71;
  color: white;
  font-size: 10px;
  font-weight: bold;
  padding: 2px 8px;
  border-radius: 0 0 0 8px;
}

.history-record-card.latest-record {
  border: 2px solid #3498db;
  background: linear-gradient(135deg, rgba(52, 152, 219, 0.05), white);
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 8px;
}

.record-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.review-status {
  font-size: 12px;
  color: #7f8c8d;
  background: rgba(127, 140, 141, 0.1);
  padding: 2px 6px;
  border-radius: 10px;
}

.record-time {
  font-size: 12px;
  color: #7f8c8d;
}

.submit-time {
  white-space: nowrap;
}

.record-content {
  margin-bottom: 12px;
}

.score-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.score-display {
  display: flex;
  align-items: baseline;
}

.score-value {
  font-size: 28px;
  font-weight: bold;
  color: #3498db;
}

.history-record-card.best-record .score-value {
  color: #2ecc71;
}

.score-divider {
  font-size: 20px;
  color: #bdc3c7;
  margin: 0 4px;
}

.total-score {
  font-size: 16px;
  color: #7f8c8d;
}

.score-percentage {
  display: flex;
  align-items: center;
  gap: 8px;
}

.score-tag {
  font-weight: bold;
}

.score-level {
  font-size: 12px;
  color: #7f8c8d;
}

.record-stats {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
  flex-wrap: wrap; /* 防止内容溢出 */
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.stat-text {
  font-size: 12px;
  color: #7f8c8d;
}

.record-badges {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.record-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}

.view-btn {
  min-width: 80px;
}

/* 首次答题提示 */
.first-attempt-card {
  background: linear-gradient(135deg, #f8f9fa 0%, #e8f4fd 100%);
  border-radius: 12px;
  padding: 40px 20px;
  margin-bottom: 20px;
  text-align: center;
  border: 2px dashed #3498db;
}

.first-attempt-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.first-attempt-title {
  font-size: 20px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0;
}

.first-attempt-desc {
  font-size: 14px;
  color: #7f8c8d;
  margin: 0;
  line-height: 1.5;
  max-width: 80%;
}

/* 试卷标题区域 */
.exam-header {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.exam-title-wrapper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.exam-title {
  margin: 0;
  font-size: 22px;
  font-weight: bold;
  color: #2c3e50;
  flex: 1;
  min-width: 0;
  line-height: 1.3;
}

.status-tag {
  margin-left: 12px;
  flex-shrink: 0;
}

.exam-description {
  margin: 12px 0 0;
  font-size: 15px;
  color: #7f8c8d;
  line-height: 1.5;
}

/* 状态提示 */
.status-alert {
  display: flex;
  align-items: center;
  background: rgba(243, 156, 18, 0.1);
  border: 1px solid rgba(243, 156, 18, 0.2);
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 20px;
}

.status-alert .van-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

.status-message {
  font-size: 14px;
  color: #f39c12;
  font-weight: 500;
}

/* 基本信息网格 */
.basic-info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.info-item {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 16px;
  display: flex;
  align-items: center;
  transition: all 0.3s ease;
}

.info-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.info-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  flex-shrink: 0;
}

.info-icon.total-questions {
  background: rgba(52, 152, 219, 0.1);
  color: #3498db;
}

.info-icon.total-score {
  background: rgba(46, 204, 113, 0.1);
  color: #2ecc71;
}

.info-icon.time-limit {
  background: rgba(243, 156, 18, 0.1);
  color: #f39c12;
}

.info-icon.participants {
  background: rgba(155, 89, 182, 0.1);
  color: #9b59b6;
}

.info-content {
  flex: 1;
}

.info-value {
  font-size: 24px;
  font-weight: bold;
  color: #2c3e50;
  line-height: 1.2;
}

.info-label {
  font-size: 13px;
  color: #7f8c8d;
  margin-top: 4px;
}

/* 详细信息区域 */
.detail-info-section {
  margin-bottom: 24px;
}

.info-section {
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid #f0f0f0;
}

.info-section:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.section-title {
  display: flex;
  align-items: center;
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 500;
  color: #2c3e50;
}

.section-title .van-icon {
  margin-right: 8px;
}

/* 时间信息 */
.time-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.time-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.time-label {
  font-size: 14px;
  color: #7f8c8d;
}

.time-value {
  font-size: 14px;
  color: #2c3e50;
  font-weight: 500;
}

/* 规则列表 */
.rules-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.rule-item {
  display: flex;
  align-items: center;
  font-size: 14px;
  color: #2c3e50;
}

.rule-item .van-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

/* 统计信息 */
.stats-info {
  display: flex;
  gap: 24px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 20px;
  background: #f8f9fa;
  border-radius: 8px;
  flex: 1;
}

.stat-label {
  font-size: 13px;
  color: #7f8c8d;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 20px;
  font-weight: bold;
  color: #3498db;
}

/* 创建者信息 */
.creator-info {
  display: flex;
  align-items: center;
}

.creator-avatar {
  margin-right: 12px;
  flex-shrink: 0;
}

.creator-details {
  flex: 1;
}

.creator-name {
  font-size: 16px;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 4px;
}

.create-time {
  font-size: 13px;
  color: #7f8c8d;
}

/* 重要提示 */
.important-notice,
.warning-notice {
  display: flex;
  border-radius: 12px;
  padding: 16px;
  margin-top: 20px;
}

.important-notice {
  background: rgba(243, 156, 18, 0.1);
  border: 1px solid rgba(243, 156, 18, 0.2);
}

.warning-notice {
  background: rgba(231, 76, 60, 0.1);
  border: 1px solid rgba(231, 76, 60, 0.2);
}

.important-notice .van-icon,
.warning-notice .van-icon {
  margin-right: 12px;
  flex-shrink: 0;
  margin-top: 2px;
}

.notice-content {
  flex: 1;
}

.notice-content h4 {
  margin: 0 0 8px 0;
  font-size: 15px;
  font-weight: 500;
}

.important-notice .notice-content h4 {
  color: #e67e22;
}

.warning-notice .notice-content h4 {
  color: #e74c3c;
}

.notice-content p {
  margin: 4px 0;
  font-size: 13px;
  color: #7f8c8d;
  line-height: 1.4;
}

/* 错误状态 */
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.error-content {
  background: white;
  border-radius: 16px;
  padding: 40px 30px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.1);
  max-width: 300px;
}

.error-text {
  margin: 20px 0;
  font-size: 16px;
  color: #2c3e50;
  line-height: 1.5;
}

.error-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 20px;
}

.error-button {
  min-width: 80px;
}

/* 开始答题按钮 */
.start-button-container {
  position: fixed;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  width: 90%;
  max-width: 400px;
  z-index: 100;
  text-align: center;
}

.start-button {
  background: linear-gradient(to right, #3498db, #2ecc71);
  border: none;
  box-shadow: 0 6px 20px rgba(52, 152, 219, 0.4);
  font-weight: bold;
  height: 56px;
  font-size: 18px;
  transition: all 0.3s ease;
}

.start-button:disabled {
  background: #95a5a6;
  box-shadow: none;
  transform: none;
}

.start-button:not(:disabled):active {
  transform: translateY(2px) scale(0.98);
}

.disabled-reason {
  margin: 12px 0 0;
  font-size: 14px;
  color: #e74c3c;
  text-align: center;
  line-height: 1.4;
}

/* 倒计时 */
.countdown-timer {
  margin-top: 16px;
  padding: 12px;
  background: rgba(52, 152, 219, 0.1);
  border-radius: 8px;
  border: 1px solid rgba(52, 152, 219, 0.2);
}

.countdown-text {
  font-size: 14px;
  color: #3498db;
  font-weight: 500;
  margin-right: 8px;
}

.countdown-number {
  font-size: 16px;
  font-weight: bold;
  color: #2ecc71;
  margin: 0 2px;
}

/* 滚动条样式 */
.history-list::-webkit-scrollbar {
  width: 6px;
}

.history-list::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.history-list::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.history-list::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

/* 响应式调整 */
@media (max-width: 480px) {
  .exam-start-page {
    padding: 12px;
    padding-bottom: 120px;
  }
  
  .exam-info-card {
    padding: 16px;
  }
  
  .exam-title {
    font-size: 20px;
  }
  
  .basic-info-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .info-item {
    padding: 14px;
  }
  
  .info-icon {
    width: 42px;
    height: 42px;
    margin-right: 12px;
  }
  
  .info-value {
    font-size: 22px;
  }
  
  .summary-stats {
    gap: 10px;
  }
  
  .stat-value {
    font-size: 20px;
  }
  
  .start-button {
    height: 50px;
    font-size: 16px;
  }
  
  .exam-title-wrapper {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .status-tag {
    margin-left: 0;
    margin-top: 8px;
    align-self: flex-start;
  }
  
  .score-value {
    font-size: 24px;
  }
  
  .history-record-card {
    padding: 12px;
  }
}

@media (max-width: 360px) {
  .exam-title {
    font-size: 18px;
  }
  
  .exam-description {
    font-size: 14px;
  }
  
  .info-value {
    font-size: 20px;
  }
  
  .time-label,
  .time-value,
  .rule-item,
  .creator-name {
    font-size: 13px;
  }
  
  .notice-content h4 {
    font-size: 14px;
  }
  
  .notice-content p {
    font-size: 12px;
  }
  
  .score-value {
    font-size: 20px;
  }
  
  .summary-stats {
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  
  .stat-value {
    font-size: 18px;
  }
}

/* 动画效果 */
.info-item,
.important-notice,
.warning-notice,
.history-record-card {
  transition: all 0.3s ease;
}

.info-item:hover {
  transform: translateY(-2px);
}

.rule-item {
  transition: all 0.2s ease;
}

.rule-item:hover {
  transform: translateX(4px);
}

/* 按钮悬停效果 */
.start-button:not(:disabled):hover {
  box-shadow: 0 8px 25px rgba(52, 152, 219, 0.5);
}

.view-btn:hover {
  background: #3498db;
  color: white;
}
</style>