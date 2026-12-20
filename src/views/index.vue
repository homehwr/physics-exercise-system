<template>
  <div class="exam-home-page">
    <!-- 全局加载动画 -->
    <div class="loading-overlay" v-if="loading">
      <van-loading size="24px" color="#2563eb" vertical>加载中...</van-loading>
    </div>

    <!-- 顶部学院信息栏 -->
    <div class="university-header">
      <div class="header-background">
        <!-- 装饰：原子轨道线稿（纯描边、无渐变，仅装饰不响应鼠标） -->
        <svg class="header-decoration" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
          <g fill="none" stroke="#fff" stroke-opacity="0.14" stroke-width="1.2">
            <ellipse cx="100" cy="100" rx="86" ry="34" />
            <ellipse cx="100" cy="100" rx="86" ry="34" transform="rotate(60 100 100)" />
            <ellipse cx="100" cy="100" rx="86" ry="34" transform="rotate(120 100 100)" />
          </g>
          <circle cx="100" cy="100" r="5" fill="#fff" fill-opacity="0.22" />
          <circle cx="186" cy="100" r="3.5" fill="#fff" fill-opacity="0.5" />
          <circle cx="70.6" cy="117" r="3.5" fill="#fff" fill-opacity="0.5" />
          <circle cx="129.4" cy="117" r="3.5" fill="#fff" fill-opacity="0.5" />
        </svg>
        <div class="logo-container">
          <img src="@/assets/wdxy.png" alt="赣南师范大学物理与电子信息学院" class="university-logo">
        </div>
        <div class="header-content">
          <div class="app-info">
            <h1 class="app-name">随机参数测评系统</h1>
            <p class="app-subtitle">个性化参数 独立解题</p>
          </div>
          <div class="current-time">
            <div class="time">{{ currentTime }}</div>
            <div class="date">{{ currentDate }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 登录状态栏：学生显示头像信息；未登录引导登录；教师/管理员引导去管理系统 -->
    <div class="login-status-bar">
      <div class="user-info" v-if="isLoggedIn && userInfo.duty == 0" @click="viewUserInfo">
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
      <!-- 平台数据概览卡片（无需登录） -->
      <div class="stats-card">
        <div class="section-title">
          <span class="section-icon"><van-icon name="bar-chart-o" size="16px" /></span>
          <h3>系统数据概览</h3>
        </div>
        <div class="stats-content">
          <div class="stat-grid">
            <div class="stat-item">
              <div class="stat-icon exam">
                <van-icon name="description" color="#2563eb" size="20px" />
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ systemStats.total_exams || 0 }}</div>
                <div class="stat-label">总试卷数</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon student">
                <van-icon name="friends-o" color="#16a34a" size="20px" />
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ systemStats.total_students || 0 }}</div>
                <div class="stat-label">学生总数</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon question">
                <van-icon name="todo-list-o" color="#d97706" size="20px" />
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ systemStats.total_questions || 0 }}</div>
                <div class="stat-label">总题目数</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon record">
                <van-icon name="notes-o" color="#7c3aed" size="20px" />
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ systemStats.total_exam_records || 0 }}</div>
                <div class="stat-label">考试记录</div>
              </div>
            </div>
          </div>

          <!-- 今日数据：考试 + 快速测评合并为一个面板 -->
          <div class="today-panel" v-if="systemStats.today_stats">
            <div class="today-stats">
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
            <div class="today-quick-stats">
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
          </div>

          <!-- 快速测评累计统计 -->
          <div class="quick-stats-section" v-if="systemStats.quick_assessment_stats">
            <h4 class="quick-stats-title">
              <van-icon name="fire-o" color="#d97706" size="16px" />快速测评统计
            </h4>
            <div class="quick-stats-grid">
              <div class="quick-stat-item">
                <div class="quick-stat-icon total">
                  <van-icon name="fire-o" color="#d97706" size="16px" />
                </div>
                <div class="quick-stat-info">
                  <div class="quick-stat-value">{{ systemStats.quick_assessment_stats.total_assessments || 0 }}</div>
                  <div class="quick-stat-label">总测评数</div>
                </div>
              </div>
              <div class="quick-stat-item">
                <div class="quick-stat-icon active">
                  <van-icon name="play-circle-o" color="#16a34a" size="16px" />
                </div>
                <div class="quick-stat-info">
                  <div class="quick-stat-value">{{ systemStats.quick_assessment_stats.active_assessments || 0 }}</div>
                  <div class="quick-stat-label">进行中</div>
                </div>
              </div>
              <div class="quick-stat-item">
                <div class="quick-stat-icon ended">
                  <van-icon name="checked" color="#64748b" size="16px" />
                </div>
                <div class="quick-stat-info">
                  <div class="quick-stat-value">{{ systemStats.quick_assessment_stats.ended_assessments || 0 }}</div>
                  <div class="quick-stat-label">已结束</div>
                </div>
              </div>
            </div>
            <div class="quick-participation">
              <div class="participation-item">
                <van-icon name="user-circle-o" size="12px" color="#2563eb" />
                <span class="participation-text">参与人次：{{ systemStats.quick_assessment_stats.total_participations || 0 }}</span>
              </div>
              <div class="participation-item">
                <van-icon name="edit" size="12px" color="#16a34a" />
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
          <div class="section-title today-header">
            <span class="section-icon"><van-icon name="clock-o" size="16px" /></span>
            <h3>今日学习情况</h3>
            <div class="today-date">{{ getCurrentDate() }}</div>
          </div>

          <div class="today-content" v-if="dailyStats.learning_summary">
            <!-- 进度环：只读展示，用 :value 绑定（computed 没有 setter，不能用 v-model） -->
            <div class="progress-section">
              <van-circle
                :value="dailyProgress"
                :rate="dailyProgress"
                :speed="100"
                :stroke-width="60"
                :size="100"
                :text="`${dailyProgress}%`"
                color="#2563eb"
              />
              <div class="progress-label">完成进度</div>
            </div>

            <!-- 学习数据 -->
            <div class="study-stats">
              <div class="study-stat">
                <div class="stat-icon correct">
                  <van-icon name="checked" size="16px" color="#16a34a" />
                </div>
                <div class="stat-info">
                  <div class="stat-value">{{ dailyStats.answer_summary?.correct_blanks || 0 }}</div>
                  <div class="stat-label">正确空数</div>
                </div>
              </div>
              <div class="study-stat">
                <div class="stat-icon wrong">
                  <van-icon name="close" size="16px" color="#dc2626" />
                </div>
                <div class="stat-info">
                  <div class="stat-value">{{ (dailyStats.answer_summary?.total_blanks || 0) - (dailyStats.answer_summary?.correct_blanks || 0) }}</div>
                  <div class="stat-label">错误空数</div>
                </div>
              </div>
              <div class="study-stat">
                <div class="stat-icon time">
                  <van-icon name="clock" size="16px" color="#d97706" />
                </div>
                <div class="stat-info">
                  <div class="stat-value">{{ dailyStats.learning_summary?.formatted_study_time || '0分钟' }}</div>
                  <div class="stat-label">学习时间</div>
                </div>
              </div>
              <div class="study-stat">
                <div class="stat-icon rate">
                  <van-icon name="chart-trending-o" size="16px" color="#2563eb" />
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
                  <van-icon name="description" color="#2563eb" size="16px" />
                </div>
                <div class="activity-info">
                  <div class="activity-value">{{ dailyStats.learning_summary.today_exams || 0 }}/{{ dailyStats.learning_summary.completed_exams || 0 }}</div>
                  <div class="activity-label">考试(完成/总数)</div>
                </div>
              </div>
              <div class="activity-item">
                <div class="activity-icon quick">
                  <van-icon name="fire-o" color="#d97706" size="16px" />
                </div>
                <div class="activity-info">
                  <div class="activity-value">{{ dailyStats.learning_summary.today_quick_assessments || 0 }}/{{ dailyStats.learning_summary.completed_quick_assessments || 0 }}</div>
                  <div class="activity-label">快速测评(完成/总数)</div>
                </div>
              </div>
              <div class="activity-item">
                <div class="activity-icon exam-rate">
                  <van-icon name="chart-trending-o" color="#16a34a" size="16px" />
                </div>
                <div class="activity-info">
                  <div class="activity-value">{{ dailyStats.answer_summary?.exam_accuracy_rate?.toFixed(1) || 0 }}%</div>
                  <div class="activity-label">考试正确率</div>
                </div>
              </div>
              <div class="activity-item">
                <div class="activity-icon quick-rate">
                  <van-icon name="chart-trending-o" color="#d97706" size="16px" />
                </div>
                <div class="activity-info">
                  <div class="activity-value">{{ dailyStats.answer_summary?.quick_accuracy_rate?.toFixed(1) || 0 }}%</div>
                  <div class="activity-label">快速测评正确率</div>
                </div>
              </div>
            </div>

            <!-- 空白统计详情 -->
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
                <div class="knowledge-head">
                  <span class="knowledge-name">{{ knowledge.name }}</span>
                  <span class="mastery-level" :class="getLevelClass(knowledge.level)">
                    {{ knowledge.level }}
                  </span>
                </div>
                <div class="knowledge-progress">
                  <!-- show-pivot 关掉 Vant 自带的百分比气泡，避免与右侧数字重复 -->
                  <van-progress
                    :percentage="knowledge.mastery_rate"
                    stroke-width="6"
                    :show-pivot="false"
                    :color="getMasteryColor(knowledge.mastery_rate)"
                  />
                  <span class="mastery-rate">{{ knowledge.mastery_rate }}%</span>
                </div>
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
                <van-icon name="bulb-o" size="14px" color="#d97706" />
                <span>{{ tip }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 正在进行的试卷 -->
        <div class="active-exam-card" v-if="activeExams.length > 0">
          <div class="card-header">
            <div class="section-title">
              <span class="section-icon danger"><van-icon name="todo-list-o" size="16px" /></span>
              <h3>进行中的试卷</h3>
            </div>
            <van-button size="small" plain type="danger" @click="continueActiveExam">继续答题</van-button>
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
                    color="#2563eb"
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
            <div class="section-title">
              <span class="section-icon"><van-icon name="description" size="16px" /></span>
              <h3>近期试卷</h3>
            </div>
            <van-button
              size="small"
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
            <van-icon name="description" size="48px" color="#cbd5e1" />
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
            <span class="guide-icon"><van-icon name="bulb-o" size="24px" /></span>
            <h3>欢迎使用随机参数课堂测评系统</h3>
          </div>
          <div class="guide-content">
            <p>个性化参数设置，每位同学题目不同</p>
            <p>快速测评，即时练习，快速掌握知识点</p>
            <p>实时成绩分析，精准掌握学习情况</p>
            <p>知识点追踪，针对性强化训练</p>
          </div>
          <div class="guide-features">
            <div class="feature-item">
              <span class="section-icon"><van-icon name="setting-o" size="16px" /></span>
              <span>个性化参数</span>
            </div>
            <div class="feature-item">
              <span class="section-icon warning"><van-icon name="fire-o" size="16px" /></span>
              <span>快速测评</span>
            </div>
            <div class="feature-item">
              <span class="section-icon success"><van-icon name="chart-trending-o" size="16px" /></span>
              <span>学情分析</span>
            </div>
            <div class="feature-item">
              <span class="section-icon purple"><van-icon name="replay" size="16px" /></span>
              <span>错题重练</span>
            </div>
          </div>
        </div>

        <div class="benefits-card">
          <h3 class="card-title">
            <span class="section-icon danger"><van-icon name="gift-o" size="16px" /></span>登录后您可以：
          </h3>
          <ul class="benefits-list">
            <li>接收老师发布的个性化试卷</li>
            <li>查看每道题的详细解析</li>
            <li>获得个性化学习建议</li>
            <li>查看成绩变化趋势</li>
            <li>与同学比较学习进度</li>
          </ul>
        </div>

        <!-- 系统特点展示 -->
        <div class="features-showcase">
          <h3 class="card-title">
            <span class="section-icon"><van-icon name="star-o" size="16px" /></span>系统特色
          </h3>
          <div class="features-grid">
            <div class="feature-showcase">
              <span class="feature-showcase-icon primary"><van-icon name="setting-o" size="22px" /></span>
              <div>
                <h4>个性化参数</h4>
                <p>老师设置参数范围，每个学生题目参数不同，杜绝抄袭</p>
              </div>
            </div>
            <div class="feature-showcase">
              <span class="feature-showcase-icon success"><van-icon name="chart-trending-o" size="22px" /></span>
              <div>
                <h4>实时反馈</h4>
                <p>答题后立即查看解析，及时纠正错误概念</p>
              </div>
            </div>
            <div class="feature-showcase">
              <span class="feature-showcase-icon warning"><van-icon name="replay" size="22px" /></span>
              <div>
                <h4>智能错题本</h4>
                <p>自动收集错题，针对性强化训练</p>
              </div>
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

    <!-- 底部固定操作条 -->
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
// 仅用于本页日期显示中文星期；用 .locale('zh-cn') 局部指定，不改动全局 dayjs 配置
import 'dayjs/locale/zh-cn';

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
      currentTime: dayjs().locale('zh-cn').format('HH:mm'),
      currentDate: dayjs().locale('zh-cn').format('MM月DD日 dddd'),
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
        this.currentTime = dayjs().locale('zh-cn').format('HH:mm');
        this.currentDate = dayjs().locale('zh-cn').format('MM月DD日 dddd');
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
    // 注意：Vant 2.x 的 Button 没有 success 类型（只有 Tag 有），返回 success 会丢失样式
    getExamButtonType(status) {
      if ([2, 3, 4].includes(status)) {
        return 'primary';  // 已完成/已批改/超时交卷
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
    
    // 获取掌握率颜色（与 home/_variables.scss 的语义色保持一致）
    getMasteryColor(rate) {
      if (rate >= 80) return '#16a34a';
      if (rate >= 60) return '#2563eb';
      if (rate >= 40) return '#d97706';
      return '#dc2626';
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

<!-- 样式入口：设计令牌与分模块样式见 src/views/home/ 目录 -->
<style scoped src="./home/index.scss" lang="scss">
</style>
