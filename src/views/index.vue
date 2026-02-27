<template>
  <div class="exam-home-page">
    <!-- 顶部学院信息栏 -->
    <div class="university-header">
      <div class="header-background">
        <div class="logo-container">
          <img src="@/assets/wdxy.png" alt="学院Logo" class="university-logo">
        </div>
        <div class="header-content">
          <div class="app-info">
            <h1 class="app-name">随机参数课堂测评系统</h1>
            <p class="app-subtitle">个性化参数 独立解题</p>
          </div>
          <div>
            <div class="current-time">
              <div class="time">{{ currentTime }}</div>
              <div class="date">{{ currentDate }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 登录状态栏 -->
    <div class="login-status-bar">
      <div class="user-info" v-if="isLoggedIn && userInfo.duty == 0"  @click="viewUserInfo">
        <van-image
          round
          width="50px"
          height="50px"
          :src="userInfo.headImg || defaultAvatar"
        />
        <div class="user-details">
          <h3>{{ userInfo.username }}</h3>
          <p>{{ userInfo.real_class }} | {{ userInfo.account }}</p>
        </div>
        <van-button size="small" plain @click="logout">退出</van-button>
      </div>
      <div class="login-prompt" v-else-if="!isLoggedIn">
        <p>登录后可开始答题练习</p>
        <van-button type="primary" size="small" @click="goToLogin">立即登录</van-button>
      </div>
      <div class="teacher-redirect" v-else-if="isLoggedIn && userInfo.duty == 1">
        <p>老师您好！请使用电脑端管理系统</p>
        <van-button type="primary" size="small" @click="redirectToTeacherSystem">前往管理系统</van-button>
      </div>
    </div>
    
    <!-- 主内容区 -->
    <div class="main-content">
      <!-- 平台数据卡片 -->
      <div class="stats-card">
        <h3><van-icon name="bar-chart-o" color="#3498db" /> 系统数据概览</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-value">{{ stats.totalExams }}</div>
            <div class="stat-label">总试卷数</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ stats.activeStudents }}</div>
            <div class="stat-label">活跃学生</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ stats.totalQuestions }}</div>
            <div class="stat-label">总题目数</div>
          </div>
        </div>
      </div>

      <!-- 登录后的学生功能 -->
      <div v-if="isLoggedIn && userInfo.duty == 0">
        <!-- 今日学习情况卡片 -->
        <div class="today-card">
          <div class="card-header">
            <h3><van-icon name="clock-o" color="#3498db" /> 今日学习情况</h3>
            <div class="status-badge" v-if="todayStats.completed > 0">
              <van-tag type="success">已完成</van-tag>
            </div>
            <van-tag v-else type="warning" plain>未开始</van-tag>
          </div>
          
          <div class="stats-container">
            <div class="stat-circle">
              <div class="circle-progress">
                <van-circle
                  v-model="todayStats.progress"
                  :rate="todayStats.progress"
                  :speed="100"
                  :text="todayStats.progress + '%'"
                  size="80px"
                  stroke-width="8"
                  color="#3498db"
                />
              </div>
              <p class="progress-label">完成进度</p>
            </div>
            
            <div class="today-details">
              <div class="detail-item">
                <div class="detail-icon correct">
                  <van-icon name="checked" size="20px" color="#2ecc71" />
                </div>
                <div class="detail-content">
                  <div class="detail-value">{{ todayStats.correct }}</div>
                  <div class="detail-label">正确题数</div>
                </div>
              </div>
              
              <div class="detail-item">
                <div class="detail-icon wrong">
                  <van-icon name="cross" size="20px" color="#e74c3c" />
                </div>
                <div class="detail-content">
                  <div class="detail-value">{{ todayStats.wrong }}</div>
                  <div class="detail-label">错误题数</div>
                </div>
              </div>
              
              <div class="detail-item">
                <div class="detail-icon time">
                  <van-icon name="clock" size="20px" color="#f39c12" />
                </div>
                <div class="detail-content">
                  <div class="detail-value">{{ todayStats.timeSpent }}</div>
                  <div class="detail-label">用时(分钟)</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 正在进行的试卷 -->
        <div class="active-exam-card" v-if="activeExams.length > 0">
          <div class="card-header">
            <h3><van-icon name="todo-list-o" color="#e74c3c" /> 进行中的试卷</h3>
            <van-button size="mini" plain type="danger" @click="continueActiveExam">继续答题</van-button>
          </div>
          
          <div class="exam-list">
            <div 
              v-for="exam in activeExams" 
              :key="exam.exam_record_id" 
              class="exam-item"
              @click="continueExam(exam)"
            >
              <div class="exam-info">
                <h4 class="exam-title">{{ exam.exam_title }}</h4>
                <p class="exam-desc" v-if="exam.start_time">开始时间: {{ formatDateTime(exam.start_time) }}</p>
                <div class="exam-progress">
                  <van-progress 
                    :percentage="exam.progress" 
                    stroke-width="4" 
                    color="#3498db"
                  />
                  <span class="progress-text">{{ exam.progress }}%</span>
                </div>
              </div>
              <div class="exam-status">
                <van-tag :type="getExamStatusTag(exam.status)">
                  {{ exam.status_display }}
                </van-tag>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 快速操作卡片 -->
        <div class="action-card">
          <van-grid :border="false" :column-num="4">
            <van-grid-item @click="startNewExam">
              <div class="action-icon exam">
                <van-icon name="edit" size="24px" />
              </div>
              <span class="action-text">扫码答题</span>
            </van-grid-item>
            <van-grid-item @click="viewHistory">
              <div class="action-icon history">
                <van-icon name="notes-o" size="24px" />
              </div>
              <span class="action-text">答题记录</span>
            </van-grid-item>
            <van-grid-item @click="viewAnalysis">
              <div class="action-icon analysis">
                <van-icon name="chart-trending-o" size="24px" />
              </div>
              <span class="action-text">学情分析</span>
            </van-grid-item>
            <van-grid-item @click="viewRanking">
              <div class="action-icon ranking">
                <van-icon name="medal-o" size="24px" />
              </div>
              <span class="action-text">成绩排行</span>
            </van-grid-item>
          </van-grid>
        </div>
        
        <!-- 最近试卷列表 -->
        <div class="recent-exam-card">
          <div class="card-header">
            <h3><van-icon name="description" color="#3498db" /> 近期试卷</h3>
            <van-button size="mini" plain type="primary" @click="viewAllExams">查看全部</van-button>
          </div>
          
          <div class="exam-list" v-if="recentExams.length > 0">
            <div 
              v-for="(exam, index) in recentExams" 
              :key="index" 
              class="exam-item"
              @click="viewExamDetail(exam)"
            >
              <div class="exam-main">
                <div class="exam-meta">
                  <div class="exam-date" v-if="exam.submit_time">
                    <span class="day">{{ formatDay(exam.submit_time) }}</span>
                    <span class="month">{{ formatMonth(exam.submit_time) }}</span>
                  </div>
                  <div class="exam-date" v-else-if="exam.start_time">
                    <span class="day">{{ formatDay(exam.start_time) }}</span>
                    <span class="month">{{ formatMonth(exam.start_time) }}</span>
                  </div>
                  <div class="exam-date" v-else>
                    <span class="day">--</span>
                    <span class="month">--月</span>
                  </div>
                  <div class="exam-content">
                    <h4 class="exam-title">{{ exam.exam_title }}</h4>
                    <p class="exam-teacher">{{ exam.status_display }}</p>
                    <div class="exam-tags">
                      <van-tag size="mini" type="primary">{{ getExamStatusText(exam.status) }}</van-tag>
                      <van-tag 
                        v-if="exam.total_score !== null" 
                        size="mini" 
                        :type="exam.total_score >= 60 ? 'success' : 'danger'"
                      >
                        {{ exam.total_score }}分
                      </van-tag>
                      <van-tag v-else size="mini" type="default">未评分</van-tag>
                    </div>
                  </div>
                </div>
                <div class="exam-actions">
                  <van-button 
                    size="mini" 
                    plain 
                    :type="getExamButtonType(exam.status)"
                    @click.stop="handleExamAction(exam)"
                  >
                    {{ getExamButtonText(exam.status) }}
                  </van-button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 空状态 -->
          <div class="empty-state" v-else>
            <van-icon name="description" size="48px" color="#ebedf0" />
            <p class="empty-text">暂无试卷</p>
            <van-button 
              size="small" 
              type="primary" 
              plain 
              @click="startNewExam"
              class="empty-button"
            >
              开始第一场考试
            </van-button>
          </div>
        </div>
        
        <!-- 知识点掌握情况 -->
        <div class="knowledge-card">
          <div class="card-header">
            <h3><van-icon name="award-o" color="#f39c12" /> 知识点掌握</h3>
            <van-button size="mini" plain type="primary" @click="viewKnowledgeDetail">详细分析</van-button>
          </div>
          
          <div class="knowledge-grid">
            <div 
              v-for="(knowledge, index) in knowledgePoints" 
              :key="index" 
              class="knowledge-item"
              @click="practiceKnowledge(knowledge.id)"
            >
              <div class="knowledge-header">
                <span class="knowledge-name">{{ knowledge.name }}</span>
                <span class="knowledge-rate">{{ knowledge.mastery }}%</span>
              </div>
              <van-progress 
                :percentage="knowledge.mastery" 
                stroke-width="6" 
                :color="getMasteryColor(knowledge.mastery)"
              />
              <div class="knowledge-stats">
                <span>正确: {{ knowledge.correct }}/{{ knowledge.total }}</span>
                <span>练习</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 激励语录 -->
        <div class="quote-card">
          <van-icon name="bulb-o" color="#3498db" size="24px" />
          <p class="quote-text">{{ dailyQuote.text }}</p>
          <p class="quote-author">— {{ dailyQuote.author }}</p>
        </div>
      </div>
      
      <!-- 未登录时的引导内容 -->
      <div class="login-guide" v-else>
        <div class="guide-card">
          <div class="guide-header">
            <van-icon name="bulb-o" size="35px" color="#3498db" />
            <h3 style="margin-top: 5px;"> &nbsp; 欢迎使用随机参数课堂测评系统</h3>
          </div>
          <div class="guide-content" style="margin-top: 10px;">
            <p>个性化参数设置，每位同学题目不同</p>
            <p>实时成绩分析，精准掌握学习情况</p>
            <p>知识点追踪，针对性强化训练</p>
          </div>
          <div class="guide-features">
            <div class="feature-item">
              <van-icon name="setting-o" color="#2ecc71" />
              <span>个性化参数</span>
            </div>
            <div class="feature-item">
              <van-icon name="chart-trending-o" color="#3498db" />
              <span>学情分析</span>
            </div>
            <div class="feature-item">
              <van-icon name="medal-o" color="#f39c12" />
              <span>成绩排名</span>
            </div>
            <div class="feature-item">
              <van-icon name="replay" color="#9b59b6" />
              <span>错题重练</span>
            </div>
          </div>
        </div>
        
        <div class="benefits-card">
          <h3><van-icon name="gift-o" color="#e74c3c" /> 登录后您可以：</h3>
          <ul class="benefits-list" style="margin-top: 10px;">
            <li>接收老师发布的个性化试卷</li>
            <li>查看每道题的详细解析</li>
            <li>获得个性化学习建议</li>
            <li>查看成绩变化趋势</li>
            <li>与同学比较学习进度</li>
          </ul>
        </div>
        
        <!-- 系统特点展示 -->
        <div class="features-showcase">
          <h3><van-icon name="star-o" color="#3498db" /> 系统特色</h3>
          <div class="features-grid">
            <div class="feature-showcase">
              <van-icon name="setting-o" size="30px" color="#3498db" />
              <h4>个性化参数</h4>
              <p>老师设置参数范围，每个学生题目参数不同，杜绝抄袭</p>
            </div>
            <div class="feature-showcase">
              <van-icon name="chart-trending-o" size="30px" color="#2ecc71" />
              <h4>实时反馈</h4>
              <p>答题后立即查看解析，及时纠正错误概念</p>
            </div>
            <div class="feature-showcase">
              <van-icon name="replay" size="30px" color="#f39c12" />
              <h4>智能错题本</h4>
              <p>自动收集错题，针对性强化训练</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 制作人信息 -->
      <div class="creator-info">
        <p>随机参数课堂测评系统 v1.0</p>
        <p>© 2026 黄文瑞 | 物电学院 毕业设计</p>
      </div>
    </div>
    
    <!-- 底部按钮 -->
    <div class="action-button-container" v-if="!loading">
      <van-button 
        v-if="isLoggedIn && userInfo.duty == 0"
        round 
        type="primary" 
        size="large" 
        icon="edit" 
        @click="startNewExam"
        class="action-button"
      >
        扫码答题
      </van-button>

      <van-button 
        v-else-if="isLoggedIn && userInfo.duty == 1"
        round 
        type="primary" 
        size="large" 
        icon="edit" 
        @click="redirectToTeacherSystem"
        class="action-button"
      >
        前往管理系统
      </van-button>
      
      <van-button 
        v-else-if="!isLoggedIn"
        round 
        type="primary" 
        size="large" 
        icon="friends-o"
        @click="goToLogin"
        class="login-button"
      >
        立即登录
      </van-button>
    </div>
  </div>
</template>

<script>
import { 
  NavBar, 
  Image, 
  Icon, 
  Tag, 
  Grid, 
  GridItem, 
  Button, 
  Progress, 
  Loading, 
  Toast,
  Circle,
  Dialog
} from 'vant';
import dayjs from 'dayjs';

export default {
  components: {
    [NavBar.name]: NavBar,
    [Image.name]: Image,
    [Icon.name]: Icon,
    [Tag.name]: Tag,
    [Grid.name]: Grid,
    [GridItem.name]: GridItem,
    [Button.name]: Button,
    [Progress.name]: Progress,
    [Loading.name]: Loading,
    [Circle.name]: Circle,
    [Dialog.name]: Dialog
  },
  data() {
    return {
      isLoggedIn: false,
      userInfo: {
        name: '',
        studentId: '',
        class: '',
        role: '', // 'student' 或 'teacher'
        avatar: ''
      },
      currentTime: dayjs().format('HH:mm'),
      currentDate: dayjs().format('YYYY年MM月DD日 dddd'),
      defaultAvatar: 'https://fanryes-00.oss-cn-shenzhen.aliyuncs.com/prod/SDB/UploadFiles/2025-04-11/20250411103839344.jpeg',
      loading: false,
      
      // 统计数据
      stats: {
        totalExams: 156,
        activeStudents: 2437,
        totalQuestions: 5320
      },
      
      // 今日学习情况
      todayStats: {
        completed: 3,
        total: 5,
        progress: 60,
        correct: 12,
        wrong: 3,
        timeSpent: 45
      },
      
      // 从接口获取的数据
      activeExams: [], // 进行中的试卷
      recentExams: [], // 近期试卷
      
      // 知识点掌握情况
      knowledgePoints: [
        { id: 1, name: '牛顿力学', mastery: 85, correct: 17, total: 20 },
        { id: 2, name: '电磁学', mastery: 72, correct: 18, total: 25 },
        { id: 3, name: '光学', mastery: 90, correct: 27, total: 30 },
        { id: 4, name: '热力学', mastery: 65, correct: 13, total: 20 },
        { id: 5, name: '量子物理', mastery: 45, correct: 9, total: 20 }
      ],
      
      // 每日语录
      dailyQuote: {
        text: '物理学是探索自然界基本规律的科学，每一个公式都蕴含着宇宙的奥秘。',
        author: '阿尔伯特·爱因斯坦'
      },
      
      timeInterval: null,
    };
  },
  computed: {
    todayStatsProgress() {
      return this.todayStats.completed / this.todayStats.total * 100;
    }
  },
  mounted() {
    this.initPage();
  },
  beforeDestroy() {
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
    }
  },
  methods: {
    initPage() {
      // 更新时间
      this.timeInterval = setInterval(() => {
        this.currentTime = dayjs().format('HH:mm');
        this.currentDate = dayjs().format('YYYY年MM月DD日 dddd');
      }, 60000);
      
      // 检查登录状态
      this.checkLoginStatus();
      
      // 加载数据
      this.loadData();
    },
    
    checkLoginStatus() {
      // 检查登录状态
      const token = localStorage.getItem('token');
      const user = this.$store.state.User;
      
      if (token && user) {
        this.isLoggedIn = true;
        this.userInfo = user;
      } else {
        this.isLoggedIn = false;
        this.userInfo = {};
      }
    },
    
    async loadData() {
      this.loading = true;
      
      try {
        // 如果用户已登录，获取考试记录
        if (this.isLoggedIn && this.userInfo.duty == 0) {
          await this.fetchMyExams();
        }
      } catch (error) {
        console.error('加载数据失败:', error);
      } finally {
        this.loading = false;
      }
    },
    
    // 获取我的考试记录
    async fetchMyExams() {
      try {
        const response = await this.$axios.get(`/student-exam/my-exams?account=${this.userInfo.account}`);
        
        if (response.data.success) {
          const exams = response.data.data.exams;
          
          // 处理进行中的试卷 (status=1)
          this.activeExams = exams
            .filter(exam => exam.status === 1) // status=1 为进行中
            .map(exam => ({
              ...exam,
              progress: exam.total_questions > 0 
                ? Math.round((exam.answered_questions / exam.total_questions) * 100) 
                : 0
            }));
          
          // 处理近期试卷 (已完成或已批改的试卷)
          this.recentExams = exams
            .filter(exam => [2, 3, 4].includes(exam.status)) // status=2,3,4 为已完成、已批改、超时交卷
            .sort((a, b) => {
              // 按提交时间倒序排列
              const timeA = a.submit_time ? new Date(a.submit_time) : new Date(a.start_time || 0);
              const timeB = b.submit_time ? new Date(b.submit_time) : new Date(b.start_time || 0);
              return timeB - timeA;
            })
            .slice(0, 5); // 只显示最近5个
            
          console.log('获取考试记录成功:', {
            activeExams: this.activeExams,
            recentExams: this.recentExams
          });
        } else {
          Toast(response.data.message || '获取考试记录失败');
        }
      } catch (error) {
        console.error('获取考试记录失败:', error);
        Toast('网络错误，获取考试记录失败');
      }
    },
    
    goToLogin() {
      this.$router.push('/login');
    },
    
    studentLogin() {
      // 模拟学生登录
      const mockStudent = {
        name: '张三',
        studentId: '20231001',
        class: '物理2201班',
        role: 'student',
        avatar: 'https://img.yzcdn.cn/vant/user-active.png'
      };
      
      localStorage.setItem('exam_token', 'mock_token_student');
      localStorage.setItem('exam_user', JSON.stringify(mockStudent));
      
      this.isLoggedIn = true;
      this.userInfo = mockStudent;
      
      Toast.success('学生登录成功！');
    },
    
    teacherLogin() {
      // 模拟老师登录
      const mockTeacher = {
        name: '李老师',
        role: 'teacher',
        avatar: 'https://img.yzcdn.cn/vant/user-active.png'
      };
      
      localStorage.setItem('exam_token', 'mock_token_teacher');
      localStorage.setItem('exam_user', JSON.stringify(mockTeacher));
      
      this.isLoggedIn = true;
      this.userInfo = mockTeacher;
      
      Toast.success('老师登录成功！跳转到管理系统...');
      
      // 3秒后跳转到老师管理系统
      setTimeout(() => {
        this.redirectToTeacherSystem();
      }, 3000);
    },
    
    logout() {
      localStorage.removeItem('exam_token');
      localStorage.removeItem('exam_user');
      this.clearUserInfo();
      localStorage.removeItem('token');
      this.isLoggedIn = false;
      this.userInfo = {};
      Toast.success('已退出登录');
    },
    clearUserInfo() {
      this.$store.commit('SET_USER', null);
      this.$store.commit('SET_TOKEN', null);
    },
    redirectToTeacherSystem() {
      // 跳转到老师管理系统
      this.$router.push('/manage');
    },
    
    startNewExam() {
      this.$router.push('/scan');
    },
    
    viewHistory() {
      this.$router.push('/exam/history');
    },
    
    viewAnalysis() {
      this.$router.push('/analysis');
    },
    
    viewRanking() {
      this.$router.push('/ranking');
    },
    
    viewAllExams() {
      this.$router.push('/exam/list');
    },
    
    continueActiveExam() {
      if (this.activeExams.length > 0) {
        this.continueExam(this.activeExams[0]);
      }
    },
    
    continueExam(exam) {
      // 继续答题，跳转到答题页面
      this.$router.push({
        path: `/exam-question-show`,
        query: {
          exam_record_id: exam.exam_record_id,
          exam_id: exam.exam_id,
          title: exam.exam_title
        }
      });
    },
    
    // 查看试卷详情
    viewExamDetail(exam) {
      // 跳转到试卷开始页面
      this.$router.push(`/exam-start?exam_id=${exam.exam_id}`);
    },
    
    handleExamAction(exam) {
      if ([2, 3, 4].includes(exam.status)) {
        // 已完成/已批改/超时交卷，查看结果
        this.viewExamResult(exam);
      } else if (exam.status === 1) {
        // 进行中，继续答题
        this.continueExam(exam);
      } else {
        // 未开始，跳转到开始页面
        this.viewExamDetail(exam);
      }
    },
    
    // 查看考试结果
    viewExamResult(exam) {
      this.$router.push({
        path: `/exam-result-detail?exam_record_id=${exam.exam_record_id}`
      });
    },
    
    viewKnowledgeDetail() {
      this.$router.push('/knowledge');
    },
    
    practiceKnowledge(knowledgeId) {
      Toast(`开始练习知识点 ${knowledgeId}`);
      // 实际中应该跳转到对应知识点的练习页面
    },
    
    getMasteryColor(mastery) {
      if (mastery >= 80) return '#2ecc71';
      if (mastery >= 60) return '#3498db';
      if (mastery >= 40) return '#f39c12';
      return '#e74c3c';
    },

    viewUserInfo(){
      this.$router.push('/info');
    },
    
    // 格式化日期时间
    formatDateTime(timestamp) {
      if (!timestamp) return '--';
      
      try {
        const date = new Date(timestamp);
        if (isNaN(date.getTime())) {
          return timestamp.substring(0, 16);
        }
        
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        
        return `${year}-${month}-${day} ${hours}:${minutes}`;
      } catch (error) {
        console.error('日期格式化错误:', error);
        return timestamp;
      }
    },
    
    // 格式化日
    formatDay(timestamp) {
      if (!timestamp) return '--';
      
      try {
        const date = new Date(timestamp);
        if (isNaN(date.getTime())) {
          return '--';
        }
        
        return date.getDate().toString();
      } catch (error) {
        console.error('日期格式化错误:', error);
        return '--';
      }
    },
    
    // 格式化月
    formatMonth(timestamp) {
      if (!timestamp) return '--月';
      
      try {
        const date = new Date(timestamp);
        if (isNaN(date.getTime())) {
          return '--月';
        }
        
        return (date.getMonth() + 1) + '月';
      } catch (error) {
        console.error('日期格式化错误:', error);
        return '--月';
      }
    },
    
    // 获取考试状态标签类型
    getExamStatusTag(status) {
      const statusMap = {
        0: 'default',   // 未开始
        1: 'danger',    // 进行中
        2: 'primary',   // 已交卷
        3: 'success',   // 已批改
        4: 'warning'    // 超时交卷
      };
      return statusMap[status] || 'default';
    },
    
    // 获取考试状态文本
    getExamStatusText(status) {
      const statusMap = {
        0: '未开始',
        1: '进行中',
        2: '已交卷',
        3: '已批改',
        4: '超时交卷'
      };
      return statusMap[status] || '未知';
    },
    
    // 获取考试按钮类型
    getExamButtonType(status) {
      if ([2, 3, 4].includes(status)) {
        return 'success';  // 已完成/已批改/超时交卷
      } else if (status === 1) {
        return 'warning';  // 进行中
      } else {
        return 'primary';  // 未开始
      }
    },
    
    // 获取考试按钮文本
    getExamButtonText(status) {
      if ([2, 3, 4].includes(status)) {
        return '查看结果';  // 已完成/已批改/超时交卷
      } else if (status === 1) {
        return '继续答题';  // 进行中
      } else {
        return '开始答题';  // 未开始
      }
    }
  }
};
</script>

<style scoped>
/* 保持原有的样式不变 */
.exam-home-page {
  background: linear-gradient(135deg, #f5f7fa 0%, #e4edf9 100%);
  min-height: 100vh;
  padding-bottom: 90px;
}

/* 顶部学院信息栏 */
.university-header {
  position: relative;
  z-index: 10;
}

.header-background {
  background: linear-gradient(135deg, #3498db 0%, #2ecc71 100%);
  padding: 16px 12px 14px;
  border-radius: 0 0 20px 20px;
  box-shadow: 0 4px 20px rgba(52, 152, 219, 0.3);
  color: white;
}

.logo-container {
  text-align: center;
  margin-bottom: 8px;
}

.university-logo {
  height: 45px;
  max-width: 100%;
  border-radius: 8px;
  object-fit: contain;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: nowrap;
}

.app-info {
  flex: 1;
  min-width: 0;
  text-align: center;
}

.app-name {
  margin: 0;
  font-size: 27px;
  font-weight: bold;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.app-subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  opacity: 0.9;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.current-time {
  text-align: right;
  flex-shrink: 0;
  margin-left: 10px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.current-time .time {
  font-size: 16px;
  font-weight: bold;
  line-height: 1.2;
  white-space: nowrap;
}

.current-time .date {
  font-size: 12px;
  margin-top: 2px;
  opacity: 0.9;
  line-height: 1.2;
  white-space: nowrap;
}

/* 登录状态栏 */
.login-status-bar {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin: 10px 16px 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  position: relative;
  z-index: 5;
}

.user-info {
  display: flex;
  align-items: center;
}

.user-info .van-image {
  margin-right: 12px;
}

.user-details {
  flex: 1;
}

.user-details h3 {
  margin: 0;
  font-size: 16px;
  color: #2c3e50;
}

.user-details p {
  margin: 4px 0 0;
  font-size: 12px;
  color: #7f8c8d;
}

.login-prompt,
.teacher-redirect {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.login-prompt p,
.teacher-redirect p {
  margin: 0;
  font-size: 14px;
  color: #2c3e50;
}

/* 主内容区 */
.main-content {
  padding: 0 16px;
}

/* 卡片通用样式 */
.stats-card,
.today-card,
.active-exam-card,
.action-card,
.recent-exam-card,
.knowledge-card,
.quote-card,
.guide-card,
.benefits-card,
.features-showcase {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
}

/* 平台数据卡片 */
.stats-grid {
  display: flex;
  justify-content: space-around;
  margin-top: 20px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 10px;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #3498db;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #7f8c8d;
}

/* 今日学习情况卡片 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.card-header h3 {
  margin: 0;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 500;
  display: flex;
  align-items: center;
}

.card-header h3 .van-icon {
  margin-right: 8px;
}

.stats-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-circle {
  text-align: center;
  flex: 1;
}

.progress-label {
  margin-top: 8px;
  font-size: 14px;
  color: #7f8c8d;
}

.today-details {
  flex: 2;
  padding-left: 20px;
}

.detail-item {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.detail-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
}

.detail-icon.correct {
  background-color: rgba(46, 204, 113, 0.1);
}

.detail-icon.wrong {
  background-color: rgba(231, 76, 60, 0.1);
}

.detail-icon.time {
  background-color: rgba(243, 156, 18, 0.1);
}

.detail-value {
  font-size: 18px;
  font-weight: bold;
  color: #2c3e50;
  line-height: 1;
}

.detail-label {
  font-size: 12px;
  color: #7f8c8d;
  margin-top: 2px;
}

/* 进行中的试卷卡片 */
.exam-list {
  display: flex;
  flex-direction: column;
}

.exam-item {
  padding: 16px 0;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.exam-item:hover {
  background-color: #f8f9fa;
}

.exam-item:last-child {
  border-bottom: none;
}

.exam-info {
  flex: 1;
}

.exam-title {
  margin: 0 0 4px 0;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 500;
}

.exam-desc {
  margin: 0 0 8px 0;
  font-size: 12px;
  color: #7f8c8d;
}

.exam-progress {
  display: flex;
  align-items: center;
}

.exam-progress .van-progress {
  flex: 1;
  margin-right: 10px;
}

.progress-text {
  font-size: 12px;
  color: #3498db;
  min-width: 40px;
}

/* 快速操作卡片 */
.action-icon {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
  transition: all 0.3s ease;
}

.action-icon:active {
  transform: scale(0.95);
}

.action-icon.exam {
  background: rgba(52, 152, 219, 0.1);
  color: #3498db;
}

.action-icon.history {
  background: rgba(46, 204, 113, 0.1);
  color: #2ecc71;
}

.action-icon.analysis {
  background: rgba(243, 156, 18, 0.1);
  color: #f39c12;
}

.action-icon.ranking {
  background: rgba(155, 89, 182, 0.1);
  color: #9b59b6;
}

.action-text {
  font-size: 12px;
  color: #2c3e50;
}

/* 近期试卷卡片 */
.exam-main {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.exam-meta {
  display: flex;
  align-items: center;
  flex: 1;
}

.exam-date {
  min-width: 50px;
  text-align: center;
  margin-right: 16px;
}

.exam-date .day {
  display: block;
  font-size: 20px;
  font-weight: bold;
  color: #3498db;
}

.exam-date .month {
  display: block;
  font-size: 12px;
  color: #7f8c8d;
}

.exam-content {
  flex: 1;
}

.exam-title {
  margin: 0 0 4px 0;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 500;
}

.exam-teacher {
  margin: 0 0 8px 0;
  font-size: 12px;
  color: #7f8c8d;
}

.exam-tags {
  display: flex;
  gap: 8px;
}

/* 知识点掌握卡片 */
.knowledge-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.knowledge-item {
  padding: 12px;
  border-radius: 8px;
  background: #f8f9fa;
  cursor: pointer;
  transition: all 0.2s ease;
}

.knowledge-item:hover {
  background: #e9ecef;
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.knowledge-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.knowledge-name {
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
}

.knowledge-rate {
  font-size: 16px;
  font-weight: bold;
  color: #3498db;
}

.knowledge-stats {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
  font-size: 12px;
  color: #7f8c8d;
}

/* 激励语录卡片 */
.quote-card {
  text-align: center;
  padding: 25px 20px;
  background: linear-gradient(135deg, rgba(52, 152, 219, 0.1) 0%, rgba(46, 204, 113, 0.1) 100%);
  border: 1px solid rgba(52, 152, 219, 0.2);
  border-radius: 16px;
}

.quote-text {
  font-size: 16px;
  color: #2c3e50;
  font-style: italic;
  line-height: 1.6;
  margin: 16px 0;
}

.quote-author {
  font-size: 14px;
  color: #7f8c8d;
  margin: 0;
}

/* 未登录引导内容 */
.login-guide {
  margin-top: 20px;
}

.guide-header {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
}

.guide-content p {
  margin: 5px 0;
  color: #7f8c8d;
  line-height: 1.5;
}

.guide-features {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-top: 20px;
}

.feature-item {
  display: flex;
  align-items: center;
  padding: 8px;
  background: #f8f9fa;
  border-radius: 8px;
}

.feature-item .van-icon {
  margin-right: 8px;
}

.feature-item span {
  font-size: 12px;
  color: #2c3e50;
}

.benefits-card h3 {
  margin: 0 0 15px 0;
  font-size: 16px;
  color: #2c3e50;
  display: flex;
  align-items: center;
}

.benefits-card h3 .van-icon {
  margin-right: 8px;
}

.benefits-list {
  padding-left: 20px;
  color: #7f8c8d;
  line-height: 1.8;
}

/* 系统特点展示 */
.features-showcase h3 {
  margin: 0 0 20px 0;
  font-size: 16px;
  color: #2c3e50;
  display: flex;
  align-items: center;
}

.features-showcase h3 .van-icon {
  margin-right: 8px;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
}

.feature-showcase {
  text-align: center;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 12px;
  transition: all 0.3s ease;
}

.feature-showcase:hover {
  transform: translateY(-5px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.1);
}

.feature-showcase h4 {
  margin: 10px 0 5px 0;
  font-size: 14px;
  color: #2c3e50;
}

.feature-showcase p {
  margin: 0;
  font-size: 11px;
  color: #7f8c8d;
  line-height: 1.4;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px 0;
  text-align: center;
}

.empty-text {
  margin: 16px 0;
  color: #95a5a6;
  font-size: 16px;
}

.empty-button {
  width: 120px;
}

/* 制作人信息 */
.creator-info {
  text-align: center;
  color: #95a5a6;
  font-size: 12px;
  padding: 20px 0;
  line-height: 1.8;
}

/* 底部按钮容器 */
.action-button-container {
  position: fixed;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  width: 80%;
  max-width: 300px;
  z-index: 100;
}

.action-button,
.login-button {
  border: none;
  box-shadow: 0 6px 15px rgba(52, 152, 219, 0.4);
  font-weight: bold;
  height: 50px;
}

.action-button {
  background: linear-gradient(to right, #3498db, #2ecc71);
}

.login-button {
  background: linear-gradient(to right, #3498db, #9b59b6);
}

/* 登录对话框 */
.login-dialog-content {
  padding: 20px;
  text-align: center;
}

.login-dialog-content p {
  margin: 10px 0;
  color: #7f8c8d;
  line-height: 1.5;
}

/* 响应式调整 */
@media (max-width: 480px) {
  .header-content {
    align-items: flex-start;
  }
  
  .current-time {
    text-align: left;
    margin-top: 12px;
    float: right;
  }
  
  .stats-container {
    flex-direction: column;
  }
  
  .today-details {
    padding-left: 0;
    margin-top: 20px;
    width: 100%;
  }
  
  .exam-main {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .exam-actions {
    margin-top: 10px;
    width: 100%;
  }
  
  .exam-actions .van-button {
    width: 100%;
  }
  
  .features-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .app-name {
    font-size: 23px;
  }
  
  .app-subtitle {
    font-size: 12px;
  }
  
  .current-time .time {
    font-size: 18px;
  }
  
  .current-time .date {
    font-size: 12px;
  }
  
  .login-prompt,
  .teacher-redirect {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .login-prompt .van-button,
  .teacher-redirect .van-button {
    margin-top: 12px;
    width: 100%;
  }
  
  .stat-value {
    font-size: 22px;
  }
  
  .stat-label {
    font-size: 12px;
  }
}

/* 动画效果 */
.action-icon {
  transition: all 0.3s ease;
}

.exam-item {
  transition: all 0.2s ease;
}

.exam-item:active {
  background-color: #f5f7fa;
}

.action-button,
.login-button {
  transition: all 0.3s ease;
}

.action-button:active,
.login-button:active {
  transform: translateX(-50%) scale(0.98);
}

.knowledge-item {
  transition: all 0.3s ease;
}

.feature-showcase {
  transition: all 0.3s ease;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

@media (max-width: 400px) {
  .header-background {
    padding: 14px 10px 12px;
  }
  
  .app-name {
    font-size: 21px;
  }
  
  .app-subtitle {
    font-size: 11px;
  }
  
  .current-time .time {
    font-size: 15px;
  }
  
  .current-time .date {
    font-size: 11px;
  }
}

@media (max-width: 360px) {
  .app-name {
    font-size: 18px;
  }
  
  .current-time .time {
    font-size: 14px;
  }
}

@media (max-width: 332px) {
  .app-name {
    font-size: 17px;
  }
  
  .current-time .time {
    font-size: 12px;
  }
}

@media (max-width: 320px) {
  .app-name {
    font-size: 16px;
  }
  
  .app-subtitle {
    font-size: 10px;
  }
  
  .current-time {
    margin-left: 8px;
  }
  
  .current-time .time {
    font-size: 13px;
  }
  
  .current-time .date {
    font-size: 10px;
  }
}
</style>