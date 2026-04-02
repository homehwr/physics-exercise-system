<template>
  <div class="exam-home-page">
    <!-- 全局加载动画 -->
    <div class="loading-overlay" v-if="loading">
      <van-loading size="24px" color="#3498db" vertical>加载中...</van-loading>
    </div>
    
    <!-- 顶部学院信息栏 -->
    <div class="university-header">
      <div class="header-background">
        <div class="logo-container">
          <img src="@/assets/wdxy.png" alt="学院Logo" class="university-logo">
        </div>
        <div class="header-content">
          <div class="app-info">
            <h1 class="app-name">随机参数测评系统</h1>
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
          :src="userInfo.head_img || defaultAvatar"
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
      <div class="teacher-redirect" v-else-if="isLoggedIn && userInfo.duty == 2">
        <p>管理员您好！请使用电脑端管理系统</p>
        <van-button type="primary" size="small" @click="redirectToTeacherSystem">前往管理系统</van-button>
      </div>
    </div>
    
    <!-- 主内容区 -->
    <div class="main-content">
      <!-- 平台数据概览卡片 -->
      <div class="stats-card">
        <div class="stats-header">
          <van-icon name="bar-chart-o" color="#3498db" size="20px" />
          <h3>系统数据概览</h3>
        </div>
        <div class="stats-content">
          <div class="stat-grid">
            <div class="stat-item">
              <div class="stat-icon exam">
                <van-icon name="description" color="#3498db" size="20px" />
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ systemStats.total_exams || 0 }}</div>
                <div class="stat-label">总试卷数</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon student">
                <van-icon name="friends-o" color="#2ecc71" size="20px" />
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ systemStats.total_students || 0 }}</div>
                <div class="stat-label">学生总数</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon question">
                <van-icon name="todo-list-o" color="#f39c12" size="20px" />
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ systemStats.total_questions || 0 }}</div>
                <div class="stat-label">总题目数</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon record">
                <van-icon name="notes-o" color="#9b59b6" size="20px" />
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ systemStats.total_exam_records || 0 }}</div>
                <div class="stat-label">考试记录</div>
              </div>
            </div>
          </div>
          
          <!-- 今日数据 -->
          <div class="today-stats" v-if="systemStats.today_stats">
            <div class="today-item">
              <span class="today-label">今日考试</span>
              <span class="today-value">{{ systemStats.today_stats.today_scheduled_exams || 0 }}</span>
            </div>
            <div class="today-item">
              <span class="today-label">今日已结束</span>
              <span class="today-value">{{ systemStats.today_stats.today_completed_exams || 0 }}</span>
            </div>
            <div class="today-item">
              <span class="today-label">有活动考试</span>
              <span class="today-value">{{ systemStats.today_stats.today_active_exams || 0 }}</span>
            </div>
          </div>

          <!-- 新增：今日快速测评数据 -->
          <div class="today-quick-stats" v-if="systemStats.today_stats">
            <div class="today-quick-title">今日快速测评</div>
            <div class="today-quick-grid">
              <div class="today-quick-item">
                <span class="today-quick-label">创建数量</span>
                <span class="today-quick-value">{{ systemStats.today_stats.today_quick_assessments || 0 }}</span>
              </div>
              <div class="today-quick-item">
                <span class="today-quick-label">参与人次</span>
                <span class="today-quick-value">{{ systemStats.today_stats.today_quick_participations || 0 }}</span>
              </div>
            </div>
          </div>
          
          <!-- 快速测评统计 -->
          <div class="quick-stats-section" v-if="systemStats.quick_assessment_stats">
            <h4 class="quick-stats-title">快速测评统计</h4>
            <div class="quick-stats-grid">
              <div class="quick-stat-item">
                <div class="quick-stat-icon">
                  <van-icon name="flame-o" color="#E6A23C" size="16px" />
                </div>
                <div class="quick-stat-info">
                  <div class="quick-stat-value">{{ systemStats.quick_assessment_stats.total_assessments || 0 }}</div>
                  <div class="quick-stat-label">总测评数</div>
                </div>
              </div>
              <div class="quick-stat-item">
                <div class="quick-stat-icon">
                  <van-icon name="play-circle-o" color="#67C23A" size="16px" />
                </div>
                <div class="quick-stat-info">
                  <div class="quick-stat-value">{{ systemStats.quick_assessment_stats.active_assessments || 0 }}</div>
                  <div class="quick-stat-label">进行中</div>
                </div>
              </div>
              <div class="quick-stat-item">
                <div class="quick-stat-icon">
                  <van-icon name="checked" color="#909399" size="16px" />
                </div>
                <div class="quick-stat-info">
                  <div class="quick-stat-value">{{ systemStats.quick_assessment_stats.ended_assessments || 0 }}</div>
                  <div class="quick-stat-label">已结束</div>
                </div>
              </div>
            </div>
            <div class="quick-participation">
              <div class="participation-item">
                <van-icon name="user-circle-o" size="12px" color="#3498db" />
                <span class="participation-text">参与人次：{{ systemStats.quick_assessment_stats.total_participations || 0 }}</span>
              </div>
              <div class="participation-item">
                <van-icon name="edit" size="12px" color="#2ecc71" />
                <span class="participation-text">提交人次：{{ systemStats.quick_assessment_stats.submitted_participations || 0 }}</span>
              </div>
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
          <van-grid-item @click="viewQuickAssessment">
            <div class="action-icon quick">
              <van-icon name="notes-o" size="24px" />
            </div>
            <span class="action-text">快速测评</span>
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
      <!-- 登录后的学生功能 -->
      <div v-if="isLoggedIn && userInfo.duty == 0">
        <!-- 今日学习情况卡片 -->
        <div class="today-card">
          <div class="today-header">
            <van-icon name="clock-o" color="#3498db" size="20px" />
            <h3>今日学习情况</h3>
            <div class="today-date">{{ getCurrentDate() }}</div>
          </div>
          
          <div class="today-content" v-if="dailyStats.learning_summary">
            <!-- 进度环 -->
            <div class="progress-section">
              <van-circle
                v-model="dailyProgress"
                :rate="dailyProgress"
                :speed="100"
                :stroke-width="60"
                :size="100"
                :text="`${dailyProgress}%`"
                color="#3498db"
              />
              <div class="progress-label">完成进度</div>
            </div>
            
            <!-- 学习数据 -->
            <div class="study-stats">
              <div class="study-stat">
                <div class="stat-icon correct">
                  <van-icon name="checked" size="16px" color="#2ecc71" />
                </div>
                <div class="stat-info">
                  <div class="stat-value">{{ dailyStats.answer_summary?.correct_blanks || 0 }}</div>
                  <div class="stat-label">正确空数</div>
                </div>
              </div>
              
              <div class="study-stat">
                <div class="stat-icon wrong">
                  <van-icon name="close" size="16px" color="#e74c3c" />
                </div>
                <div class="stat-info">
                  <div class="stat-value">{{ (dailyStats.answer_summary?.total_blanks || 0) - (dailyStats.answer_summary?.correct_blanks || 0) }}</div>
                  <div class="stat-label">错误空数</div>
                </div>
              </div>
              
              <div class="study-stat">
                <div class="stat-icon time">
                  <van-icon name="clock" size="16px" color="#f39c12" />
                </div>
                <div class="stat-info">
                  <div class="stat-value">{{ dailyStats.learning_summary?.formatted_study_time || '0分钟' }}</div>
                  <div class="stat-label">学习时间</div>
                </div>
              </div>
              
              <div class="study-stat">
                <div class="stat-icon rate">
                  <van-icon name="chart-trending-o" size="16px" color="#3498db" />
                </div>
                <div class="stat-info">
                  <div class="stat-value">{{ dailyStats.answer_summary?.overall_accuracy_rate?.toFixed(1) || 0 }}%</div>
                  <div class="stat-label">正确率</div>
                </div>
              </div>
            </div>
          </div>
          <!-- 今日活动统计 -->
          <div class="activity-stats" v-if="dailyStats.learning_summary && dailyStats.answer_summary">
            <h4 class="activity-title">今日活动详情</h4>
            <div class="activity-grid">
              <div class="activity-item">
                <div class="activity-icon exam">
                  <van-icon name="description" color="#3498db" size="16px" />
                </div>
                <div class="activity-info">
                  <div class="activity-value">{{ dailyStats.learning_summary.today_exams || 0 }}/{{ dailyStats.learning_summary.completed_exams || 0 }}</div>
                  <div class="activity-label">考试(完成/总数)</div>
                </div>
              </div>
              <div class="activity-item">
                <div class="activity-icon quick">
                  <van-icon name="flame-o" color="#E6A23C" size="16px" />
                </div>
                <div class="activity-info">
                  <div class="activity-value">{{ dailyStats.learning_summary.today_quick_assessments || 0 }}/{{ dailyStats.learning_summary.completed_quick_assessments || 0 }}</div>
                  <div class="activity-label">快速测评(完成/总数)</div>
                </div>
              </div>
              <div class="activity-item">
                <div class="activity-icon exam-rate">
                  <van-icon name="chart-trending-o" color="#67C23A" size="16px" />
                </div>
                <div class="activity-info">
                  <div class="activity-value">{{ dailyStats.answer_summary?.exam_accuracy_rate?.toFixed(1) || 0 }}%</div>
                  <div class="activity-label">考试正确率</div>
                </div>
              </div>
              <div class="activity-item">
                <div class="activity-icon quick-rate">
                  <van-icon name="chart-trending-o" color="#E6A23C" size="16px" />
                </div>
                <div class="activity-info">
                  <div class="activity-value">{{ dailyStats.answer_summary?.quick_accuracy_rate?.toFixed(1) || 0 }}%</div>
                  <div class="activity-label">快速测评正确率</div>
                </div>
              </div>
            </div>
            
            <!-- 新增：空白统计详情 -->
            <div class="blank-details" v-if="dailyStats.answer_summary">
              <div class="blank-stat-row">
                <span class="blank-stat-label">考试正确空数：</span>
                <span class="blank-stat-value">{{ dailyStats.answer_summary.exam_correct_answers || 0 }}</span>
              </div>
              <div class="blank-stat-row">
                <span class="blank-stat-label">快速测评正确空数：</span>
                <span class="blank-stat-value">{{ dailyStats.answer_summary.quick_correct_blanks || 0 }}</span>
              </div>
              <div class="blank-stat-row">
                <span class="blank-stat-label">总空白数：</span>
                <span class="blank-stat-value">{{ dailyStats.answer_summary.total_blanks || 0 }}</span>
              </div>
            </div>
          </div>
          <!-- 知识点摘要 -->
          <div class="knowledge-summary" v-if="dailyStats.knowledge_summary && dailyStats.knowledge_summary.length > 0">
            <h4>知识点掌握</h4>
            <div class="knowledge-items">
              <div 
                v-for="(knowledge, index) in dailyStats.knowledge_summary" 
                :key="index" 
                class="knowledge-item"
              >
                <div class="knowledge-name">{{ knowledge.name }}</div>
                <div class="knowledge-progress">
                  <van-progress 
                    :percentage="knowledge.mastery_rate" 
                    stroke-width="4" 
                    :color="getMasteryColor(knowledge.mastery_rate)"
                  />
                  <span class="mastery-rate">{{ knowledge.mastery_rate }}%</span>
                </div>
                <span class="mastery-level" :class="getLevelClass(knowledge.level)">
                  {{ knowledge.level }}
                </span>
              </div>
            </div>
          </div>
          
          <!-- 学习建议 -->
          <div class="study-tips" v-if="dailyStats.tips && dailyStats.tips.length > 0">
            <h4>学习建议</h4>
            <div class="tips-list">
              <div 
                v-for="(tip, index) in dailyStats.tips" 
                :key="index" 
                class="tip-item"
              >
                <van-icon name="bulb-o" size="14px" color="#f39c12" />
                <span>{{ tip }}</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 正在进行的试卷 -->
        <div class="active-exam-card" v-if="activeExams.length > 0">
          <div class="card-header">
            <div class="header-left">
              <van-icon name="todo-list-o" color="#e74c3c" size="20px" />
              <h3>进行中的试卷</h3>
            </div>
            <van-button 
              size="mini" 
              plain 
              type="danger" 
              @click="continueActiveExam"
              v-if="activeExams.length > 0"
            >
              继续答题
            </van-button>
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
                <p class="exam-time" v-if="exam.start_time">
                  <van-icon name="clock-o" size="12px" />
                  开始时间: {{ formatDateTime(exam.start_time) }}
                </p>
                <div class="exam-progress">
                  <van-progress 
                    :percentage="exam.progress" 
                    stroke-width="6" 
                    color="#3498db"
                  />
                  <span class="progress-text">已完成: {{ exam.answered_questions }}/{{ exam.total_questions }}</span>
                </div>
              </div>
              <div class="exam-status">
                <van-tag :type="getExamStatusTag(exam.status)" size="medium">
                  {{ exam.status_display }}
                </van-tag>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 最近试卷列表 -->
        <div class="recent-exam-card">
          <div class="card-header">
            <div class="header-left">
              <van-icon name="description" color="#3498db" size="20px" />
              <h3>近期试卷</h3>
            </div>
            <van-button 
              size="mini" 
              plain 
              type="primary" 
              @click="viewAllExams"
              v-if="recentExams.length > 0"
            >
              查看全部
            </van-button>
          </div>
          
          <div class="exam-list" v-if="recentExams.length > 0">
            <div 
              v-for="(exam, index) in recentExams" 
              :key="index" 
              class="exam-item"
              @click="handleExamClick(exam)"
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
                    <p class="exam-status-info">{{ exam.status_display }}</p>
                    <div class="exam-tags">
                      <van-tag size="mini" :type="getExamStatusTag(exam.status)">
                        {{ getExamStatusText(exam.status) }}
                      </van-tag>
                      <van-tag 
                        v-if="exam.total_score !== null" 
                        size="mini" 
                        :type="getScoreType(exam.total_score)"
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
            <p class="empty-text">暂无考试记录</p>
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
      </div>
      
      <!-- 未登录时的引导内容 -->
      <div class="login-guide" v-else>
        <div class="guide-card">
          <div class="guide-header">
            <van-icon name="bulb-o" size="35px" color="#3498db" />
            <h3 style="margin-top: 5px;"> &nbsp; 欢迎使用随机参数课堂测评系统</h3>
          </div>
          <!-- 在未登录引导内容中，更新描述 -->
          <div class="guide-content" style="margin-top: 10px;">
            <p>个性化参数设置，每位同学题目不同</p>
            <p>快速测评，即时练习，快速掌握知识点</p>
            <p>实时成绩分析，精准掌握学习情况</p>
            <p>知识点追踪，针对性强化训练</p>
          </div>

          <!-- 在未登录引导内容中，更新功能项 -->
          <div class="guide-features">
            <div class="feature-item">
              <van-icon name="setting-o" color="#2ecc71" />
              <span>个性化参数</span>
            </div>
            <div class="feature-item">
              <van-icon name="flame-o" color="#E6A23C" />
              <span>快速测评</span>
            </div>
            <div class="feature-item">
              <van-icon name="chart-trending-o" color="#3498db" />
              <span>学情分析</span>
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
        <p>随机参数课堂测评系统 v1.7 &nbsp; 
          <el-link type="primary" href="https://gnnuhwr.cloud/media/image/%E9%9A%8F%E6%9C%BA%E5%8F%82%E6%95%B0%E8%AF%BE%E5%A0%82%E6%B5%8B%E8%AF%84%E7%B3%BB%E7%BB%9FV1.7%E7%94%A8%E6%88%B7%E8%AF%B4%E6%98%8E%E4%B9%A6.pdf">使用说明</el-link>
        </p>
        <p>备案号：<a href="https://beian.miit.gov.cn/">赣ICP备2026004031号-1</a></p>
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
        role: '',
        avatar: ''
      },
      currentTime: dayjs().format('HH:mm'),
      currentDate: dayjs().format('YYYY年MM月DD日 dddd'),
      defaultAvatar: 'https://fanryes-00.oss-cn-shenzhen.aliyuncs.com/prod/SDB/UploadFiles/2025-04-11/20250411103839344.jpeg',
      loading: true,
      
      // 系统统计数据
      systemStats: {
        total_exams: 0,
        total_students: 0,
        total_questions: 0,
        total_exam_records: 0,
        today_stats: {
          today_scheduled_exams: 0,
          today_completed_exams: 0,
          today_active_exams: 0
        },
        quick_assessment_stats: null
      },
      
      // 学生每日学习数据
      dailyStats: {
        learning_summary: null,
        answer_summary: null,
        knowledge_summary: [],
        tips: []
      },
      
      // 从接口获取的数据
      activeExams: [], // 进行中的试卷
      recentExams: [], // 近期试卷
      
      timeInterval: null,
    };
  },
  computed: {
    dailyProgress() {
      if (!this.dailyStats.learning_summary) return 0;
      
      const todayExams = this.dailyStats.learning_summary.today_exams || 0;
      const completedExams = this.dailyStats.learning_summary.completed_exams || 0;
      const todayQuick = this.dailyStats.learning_summary.today_quick_assessments || 0;
      const completedQuick = this.dailyStats.learning_summary.completed_quick_assessments || 0;
      
      const totalActivities = todayExams + todayQuick;
      const completedActivities = completedExams + completedQuick;
      
      return totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0;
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
        // 加载系统概况数据（无需登录）
        await this.fetchSystemOverview();
        
        // 如果用户已登录，获取其他数据
        if (this.isLoggedIn) {
          if (this.userInfo.duty == 0) {
            // 学生：获取考试记录和每日学习数据
            await Promise.all([
              this.fetchMyExams(),
              this.fetchDailyStats()
            ]);
          }
        }
      } catch (error) {
        console.error('加载数据失败:', error);
        Toast('网络错误，加载数据失败');
      } finally {
        this.loading = false;
      }
    },
    
    // 获取系统概况数据
    async fetchSystemOverview() {
      try {
        const response = await this.$axios.get('/statistics/system-overview');
        
        if (response.data.success) {
          const data = response.data.data;
          this.systemStats = {
            total_exams: data.core_stats.total_exams,
            total_students: data.core_stats.total_students,
            total_questions: data.core_stats.total_questions,
            total_exam_records: data.core_stats.total_exam_records,
            today_stats: data.today_stats,
            quick_assessment_stats: data.quick_assessment_stats
          };
        } else {
          Toast(response.data.message || '获取系统概况失败');
        }
      } catch (error) {
        console.error('获取系统概况失败:', error);
        Toast('网络错误，获取系统概况失败');
      }
    },
    
    // 获取学生每日学习数据
    async fetchDailyStats() {
      try {
        const response = await this.$axios.get('/statistics/student-daily-stats');
        
        if (response.data.success) {
          this.dailyStats = response.data.data;
        } else {
          Toast(response.data.message || '获取学习数据失败');
        }
      } catch (error) {
        console.error('获取每日学习数据失败:', error);
        Toast('网络错误，获取学习数据失败');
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
    
    logout() {
      localStorage.removeItem('token');
      this.$store.commit('SET_USER', null);
      this.$store.commit('SET_TOKEN', null);
      this.isLoggedIn = false;
      this.userInfo = {};
      Toast.success('已退出登录');
      this.loadData(); // 重新加载数据
    },
    
    redirectToTeacherSystem() {
      this.$router.push('/manage');
    },
    
    startNewExam() {
      this.$router.push('/scan');
    },
    
    // 新增：跳转到快速测评页面
    viewQuickAssessment() {
      this.$router.push('/quick-exam-show');
    },
    
    viewAnalysis() {
      // this.$router.push('/analysis');
      this.$router.push('/making');
    },
    
    viewRanking() {
      // this.$router.push('/ranking');
      this.$router.push('/making');
    },
    
    viewAllExams() {
      // this.$router.push('/exam/list');
      this.$router.push('/making');
    },
    
    continueActiveExam() {
      if (this.activeExams.length > 0) {
        this.continueExam(this.activeExams[0]);
      }
    },
    
    continueExam(exam) {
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
      this.$router.push(`/exam-start?exam_id=${exam.exam_id}`);
    },
    
    // 处理试卷点击
    handleExamClick(exam) {
      this.viewExamDetail(exam);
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
        path: `/exam-result-detail`,
        query: {
          exam_record_id: exam.exam_record_id
        }
      });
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
    
    // 获取当前日期
    getCurrentDate() {
      return dayjs().format('YYYY年MM月DD日');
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
    },
    
    // 获取分数类型
    getScoreType(score) {
      if (score >= 80) return 'success';
      if (score >= 60) return 'primary';
      if (score >= 0) return 'danger';
      return 'default';
    },
    
    // 获取掌握率颜色
    getMasteryColor(rate) {
      if (rate >= 80) return '#2ecc71';
      if (rate >= 60) return '#3498db';
      if (rate >= 40) return '#f39c12';
      return '#e74c3c';
    },
    
    // 获取等级样式类
    getLevelClass(level) {
      const classMap = {
        '掌握良好': 'level-good',
        '需要练习': 'level-practice',
        '需要加强': 'level-improve'
      };
      return classMap[level] || '';
    }
  }
};
</script>

<style scoped>
.exam-home-page {
  background: linear-gradient(135deg, #f5f7fa 0%, #e4edf9 100%);
  min-height: 100vh;
  padding-bottom: 90px;
}

/* 全局加载动画 */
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
  z-index: 9999;
  backdrop-filter: blur(2px);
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
  display: grid;
}

.user-info {
  display: flex;
  align-items: center;
  cursor: pointer;
  transition: all 0.3s ease;
}

.user-info:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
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
  padding: 8px 0;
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

/* 平台数据概览卡片 */
.stats-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8f4ff;
}

.stats-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.stats-header h3 {
  margin: 0 0 0 8px;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 600;
}

.stats-content {
  position: relative;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 20px;
}

.stat-item {
  display: flex;
  align-items: center;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
  transition: all 0.3s ease;
}

.stat-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  background: white;
}

.stat-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
  flex-shrink: 0;
}

.stat-icon.exam {
  background: rgba(52, 152, 219, 0.1);
}

.stat-icon.student {
  background: rgba(46, 204, 113, 0.1);
}

.stat-icon.question {
  background: rgba(243, 156, 18, 0.1);
}

.stat-icon.record {
  background: rgba(155, 89, 182, 0.1);
}

.stat-value {
  font-size: 20px;
  font-weight: bold;
  color: #2c3e50;
  line-height: 1.2;
  margin-bottom: 2px;
}

.stat-label {
  font-size: 12px;
  color: #7f8c8d;
}

.today-stats {
  display: flex;
  justify-content: space-around;
  padding: 12px;
  background: linear-gradient(135deg, rgba(52, 152, 219, 0.1) 0%, rgba(46, 204, 113, 0.1) 100%);
  border-radius: 12px;
  border: 1px solid rgba(52, 152, 219, 0.2);
}

.today-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.today-label {
  font-size: 12px;
  color: #5d6d7e;
  margin-bottom: 4px;
}

.today-value {
  font-size: 18px;
  font-weight: bold;
  color: #1a5fb4;
}

/* 今日学习情况卡片 */
.today-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8f4ff;
}

.today-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  position: relative;
}

.today-header h3 {
  margin: 0 8px;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 600;
}

.today-date {
  position: absolute;
  right: 0;
  top: 0;
  font-size: 12px;
  color: #7f8c8d;
  background: #f8f9fa;
  padding: 4px 8px;
  border-radius: 6px;
}

.today-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 20px;
}

.progress-section {
  text-align: center;
  margin-bottom: 20px;
}

.progress-label {
  font-size: 13px;
  color: #7f8c8d;
  margin-top: 8px;
}

.study-stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  width: 100%;
}

.study-stat {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.study-stat .stat-icon {
  width: 30px;
  height: 30px;
  margin-right: 8px;
}

.study-stat .stat-info {
  flex: 1;
}

.study-stat .stat-value {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 2px;
}

.study-stat .stat-label {
  font-size: 11px;
  color: #7f8c8d;
}

.knowledge-summary {
  margin-bottom: 20px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
}

.knowledge-summary h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #2c3e50;
  font-weight: 600;
}

.knowledge-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.knowledge-item {
  padding: 8px 12px;
  background: white;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}

.knowledge-name {
  font-size: 13px;
  color: #2c3e50;
  font-weight: 500;
  min-width: 100px;
  margin-right: 12px;
}

.knowledge-progress {
  flex: 1;
  /* display: flex; */
  align-items: center;
  gap: 8px;
  min-width: 150px;
  margin-right: 12px;
}

.mastery-rate {
  font-size: 12px;
  font-weight: 600;
  color: #5d6d7e;
  min-width: 40px;
  text-align: right;
}

.mastery-level {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
  min-width: 60px;
  text-align: center;
}

.mastery-level.level-good {
  background: rgba(46, 204, 113, 0.1);
  color: #2ecc71;
  border: 1px solid rgba(46, 204, 113, 0.3);
}

.mastery-level.level-practice {
  background: rgba(52, 152, 219, 0.1);
  color: #3498db;
  border: 1px solid rgba(52, 152, 219, 0.3);
}

.mastery-level.level-improve {
  background: rgba(231, 76, 60, 0.1);
  color: #e74c3c;
  border: 1px solid rgba(231, 76, 60, 0.3);
}

.study-tips {
  padding: 16px;
  background: linear-gradient(135deg, rgba(52, 152, 219, 0.1) 0%, rgba(46, 204, 113, 0.1) 100%);
  border-radius: 12px;
  border: 1px solid rgba(52, 152, 219, 0.2);
}

.study-tips h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #2c3e50;
  font-weight: 600;
}

.tips-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tip-item {
  display: flex;
  align-items: flex-start;
  font-size: 12px;
  color: #5d6d7e;
  line-height: 1.4;
}

.tip-item .van-icon {
  margin-right: 8px;
  flex-shrink: 0;
  margin-top: 1px;
}

/* 进行中的试卷卡片 */
.active-exam-card,
.recent-exam-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8f4ff;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header-left {
  display: flex;
  align-items: center;
}

.header-left h3 {
  margin: 0 8px;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 600;
}

/* 试卷列表通用样式 */
.exam-list {
  display: flex;
  flex-direction: column;
}

.exam-item {
  padding: 16px 0;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: all 0.3s ease;
}

.exam-item:hover {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 16px 8px;
  margin: 0 -8px;
}

.exam-item:last-child {
  border-bottom: none;
}

/* 进行中试卷样式 */
.exam-info {
  flex: 1;
}

.exam-title {
  margin: 0 0 8px 0;
  font-size: 15px;
  color: #2c3e50;
  font-weight: 500;
  line-height: 1.4;
}

.exam-time {
  margin: 0 0 8px 0;
  font-size: 12px;
  color: #7f8c8d;
  display: flex;
  align-items: center;
}

.exam-time .van-icon {
  margin-right: 4px;
}

.exam-progress {
  display: flex;
  align-items: center;
  gap: 8px;
}

.exam-progress .van-progress {
  flex: 1;
}

.progress-text {
  font-size: 12px;
  color: #3498db;
  min-width: 60px;
  text-align: right;
}

/* 近期试卷样式 */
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
  min-width: 0;
}

.exam-date {
  min-width: 50px;
  text-align: center;
  margin-right: 12px;
  flex-shrink: 0;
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
  min-width: 0;
}

.exam-title {
  margin: 0 0 4px 0;
  font-size: 15px;
  color: #2c3e50;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.exam-status-info {
  margin: 0 0 8px 0;
  font-size: 12px;
  color: #7f8c8d;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.exam-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.exam-actions {
  flex-shrink: 0;
  margin-left: 12px;
}

/* 快速操作卡片 */
.action-card {
  background: white;
  border-radius: 16px;
  padding: 20px 10px;
  margin-bottom: 16px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8f4ff;
}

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

/* 未登录引导内容 */
.login-guide {
  margin-top: 20px;
}

.guide-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8f4ff;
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
  border: 1px solid #e0e0e0;
}

.feature-item .van-icon {
  margin-right: 8px;
}

.feature-item span {
  font-size: 12px;
  color: #2c3e50;
}

.benefits-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8f4ff;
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
  font-size: 13px;
}

/* 系统特点展示 */
.features-showcase {
  background: white;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8f4ff;
}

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
  gap: 12px;
}

.feature-showcase {
  text-align: center;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
  transition: all 0.3s ease;
}

.feature-showcase:hover {
  transform: translateY(-5px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.1);
  background: white;
}

.feature-showcase h4 {
  margin: 8px 0 5px 0;
  font-size: 13px;
  color: #2c3e50;
  font-weight: 600;
}

.feature-showcase p {
  margin: 0;
  font-size: 11px;
  color: #7f8c8d;
  line-height: 1.4;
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
  transition: all 0.3s ease;
}

.action-button:hover,
.login-button:hover {
  transform: translateX(-10%) translateY(-2px);
  box-shadow: 0 8px 20px rgba(52, 152, 219, 0.5);
}

.action-button:active,
.login-button:active {
  transform: translateX(-10%) scale(0.98);
}

.action-button {
  background: linear-gradient(to right, #3498db, #2ecc71);
}

.login-button {
  background: linear-gradient(to right, #3498db, #9b59b6);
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
    font-size: 18px;
  }
  
  .today-value {
    font-size: 16px;
  }
  
  .knowledge-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .knowledge-name {
    min-width: auto;
    width: 100%;
  }
  
  .knowledge-progress {
    min-width: auto;
    width: 100%;
  }
  
  .features-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .exam-meta {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .exam-date {
    margin-right: 0;
    margin-bottom: 8px;
  }
  
  .exam-main {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .exam-actions {
    margin-left: 0;
    margin-top: 12px;
    width: 100%;
  }
  
  .exam-actions .van-button {
    width: 100%;
  }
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
  
  .study-stats {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 360px) {
  .app-name {
    font-size: 18px;
  }
  
  .current-time .time {
    font-size: 14px;
  }
  
  .stat-item {
    flex-direction: column;
    text-align: center;
  }
  
  .stat-icon {
    margin-right: 0;
    margin-bottom: 8px;
  }
  
  .study-stat {
    flex-direction: column;
    text-align: center;
  }
  
  .study-stat .stat-icon {
    margin-right: 0;
    margin-bottom: 4px;
  }
}

/* 快速测评统计样式 */
.quick-stats-section {
  margin-top: 20px;
  padding: 12px;
  background: linear-gradient(135deg, rgba(230, 162, 60, 0.1) 0%, rgba(243, 156, 18, 0.1) 100%);
  border-radius: 12px;
  border: 1px solid rgba(230, 162, 60, 0.2);
}

.quick-stats-title {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #E6A23C;
  font-weight: 600;
  display: flex;
  align-items: center;
}

.quick-stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.quick-stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 8px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 8px;
  border: 1px solid rgba(230, 162, 60, 0.3);
}

.quick-stat-icon {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 5px;
  background: rgba(255, 255, 255, 0.9);
}

.quick-stat-value {
  font-size: 16px;
  font-weight: bold;
  color: #E6A23C;
  margin-bottom: 2px;
}

.quick-stat-label {
  font-size: 10px;
  color: #E6A23C;
  opacity: 0.8;
}

/* 今日活动统计样式 */
.activity-stats {
  margin: 20px 0;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
}

.activity-title {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #2c3e50;
  font-weight: 600;
}

.activity-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.activity-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background: white;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.activity-icon {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 8px;
  flex-shrink: 0;
}

.activity-icon.exam {
  background: rgba(52, 152, 219, 0.1);
  color: #3498db;
}

.activity-icon.quick {
  background: rgba(230, 162, 60, 0.1);
  color: #E6A23C;
}

.activity-icon.exam-rate {
  background: rgba(103, 194, 58, 0.1);
  color: #67C23A;
}

.activity-icon.quick-rate {
  background: rgba(230, 162, 60, 0.1);
  color: #E6A23C;
}

.activity-info {
  flex: 1;
  min-width: 0;
}

.activity-value {
  font-size: 16px;
  font-weight: bold;
  color: #2c3e50;
  margin-bottom: 2px;
  line-height: 1.2;
}

.activity-label {
  font-size: 11px;
  color: #7f8c8d;
  line-height: 1.2;
}

/* 快速操作卡片新增图标样式 */
.action-icon.quick {
  background: rgba(230, 162, 60, 0.1);
  color: #E6A23C;
}

/* 响应式调整 */
@media (max-width: 480px) {
  .quick-stats-grid {
    grid-template-columns: repeat(3, 1fr);
  }
  
  .activity-grid {
    grid-template-columns: 1fr;
  }
  
  .quick-stat-value {
    font-size: 14px;
  }
  
  .activity-value {
    font-size: 14px;
  }
}

@media (max-width: 360px) {
  .quick-stats-grid {
    grid-template-columns: 1fr;
  }
  
  .quick-stat-item {
    flex-direction: row;
    text-align: left;
  }
  
  .quick-stat-icon {
    margin-right: 8px;
    margin-bottom: 0;
  }
}

/* 空白统计详情样式 */
.blank-details {
  margin-top: 12px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 8px;
  border: 1px solid rgba(52, 152, 219, 0.2);
}

.blank-stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
  font-size: 12px;
}

.blank-stat-row:last-child {
  margin-bottom: 0;
}

.blank-stat-label {
  color: #5d6d7e;
  flex: 1;
}

.blank-stat-value {
  font-weight: 600;
  color: #3498db;
  min-width: 40px;
  text-align: right;
}

/* 响应式调整 */
@media (max-width: 480px) {
  .blank-details {
    padding: 8px;
  }
  
  .blank-stat-row {
    font-size: 11px;
  }
}
/* 今日快速测评数据样式 */
.today-quick-stats {
  margin-top: 12px;
  padding: 10px;
  background: linear-gradient(135deg, rgba(230, 162, 60, 0.1) 0%, rgba(243, 156, 18, 0.1) 100%);
  border-radius: 12px;
  border: 1px solid rgba(230, 162, 60, 0.2);
}

.today-quick-title {
  font-size: 12px;
  color: #E6A23C;
  font-weight: 600;
  margin-bottom: 8px;
  text-align: center;
}

.today-quick-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.today-quick-item {
  text-align: center;
}

.today-quick-label {
  display: block;
  font-size: 10px;
  color: #E6A23C;
  opacity: 0.8;
  margin-bottom: 4px;
}

.today-quick-value {
  display: block;
  font-size: 16px;
  font-weight: bold;
  color: #E6A23C;
}

/* 快速测评参与人次样式 */
.quick-participation {
  display: flex;
  justify-content: space-around;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(230, 162, 60, 0.2);
}

.participation-item {
  display: flex;
  align-items: center;
  font-size: 11px;
  color: #5d6d7e;
}

.participation-item .van-icon {
  margin-right: 4px;
}
</style>