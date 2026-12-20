<template>
  <div class="teacher-dashboard">
    <!-- 顶部导航和标题 -->
    <div class="dashboard-header">
      <div class="header-title">
        <h1><i class="el-icon-s-data"></i> 数据中台</h1>
        <p class="header-subtitle">实时监控教学数据，精准分析学情动态</p>
      </div>
      <div class="header-actions">
        <el-button-group>
          <el-button 
            :type="activeTimeRange === '7days' ? 'primary' : ''" 
            @click="changeTimeRange('7days')"
            size="small"
          >
            近7天
          </el-button>
          <el-button 
            :type="activeTimeRange === '30days' ? 'primary' : ''" 
            @click="changeTimeRange('30days')"
            size="small"
          >
            近30天
          </el-button>
          <el-button 
            :type="activeTimeRange === 'custom' ? 'primary' : ''" 
            @click="showCustomDatePicker = true"
            size="small"
          >
            自定义
          </el-button>
        </el-button-group>
        <el-button 
          type="primary" 
          icon="el-icon-refresh" 
          @click="refreshAllData"
          :loading="loading.overview"
          size="small"
        >
          刷新数据
        </el-button>
      </div>
    </div>

    <!-- 自定义日期选择器弹窗 -->
    <el-dialog
      title="选择时间范围"
      :visible.sync="showCustomDatePicker"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-date-picker
        v-model="customDateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        value-format="yyyy-MM-dd"
        style="width: 100%;"
      >
      </el-date-picker>
      <span slot="footer" class="dialog-footer">
        <el-button @click="showCustomDatePicker = false">取消</el-button>
        <el-button type="primary" @click="applyCustomDateRange">确定</el-button>
      </span>
    </el-dialog>

    <!-- 加载状态提示 -->
    <div v-if="loading.overview" class="loading-indicator">
      <el-progress
        :percentage="loadingProgress"
        :show-text="false"
        :stroke-width="4"
        color="#409EFF"
      />
      <p>正在加载数据，请稍候...</p>
    </div>

    <!-- 概览卡片区域 -->
    <div v-if="!loading.overview" class="overview-cards">
      <!-- 学生概览 -->
      <el-card shadow="hover" class="stat-card" :style="{ '--card-color': '#3498db' }">
        <div class="stat-header">
          <i class="stat-icon el-icon-user"></i>
          <h3>学生统计</h3>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ overviewData?.stats_overview?.students?.total_students || 0 }}</div>
          <p>总学生数</p>
        </div>
        <div class="stat-footer">
          <div class="stat-item">
            <span class="label">今日活跃</span>
            <span class="value">{{ overviewData?.stats_overview?.students?.today_active_students || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">本周活跃</span>
            <span class="value">{{ overviewData?.stats_overview?.students?.week_active_students || 0 }}</span>
          </div>
        </div>
      </el-card>

      <!-- 试卷概览 -->
      <el-card shadow="hover" class="stat-card" :style="{ '--card-color': '#2ecc71' }">
        <div class="stat-header">
          <i class="stat-icon el-icon-document"></i>
          <h3>试卷统计</h3>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ overviewData?.stats_overview?.exams?.total_exams || 0 }}</div>
          <p>总试卷数</p>
        </div>
        <div class="stat-footer">
          <div class="stat-item">
            <span class="label">已发布</span>
            <span class="value">{{ overviewData?.stats_overview?.exams?.published_exams || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">已结束</span>
            <span class="value">{{ overviewData?.stats_overview?.exams?.ended_exams || 0 }}</span>
          </div>
        </div>
      </el-card>

      <!-- 考试记录概览 -->
      <el-card shadow="hover" class="stat-card" :style="{ '--card-color': '#9b59b6' }">
        <div class="stat-header">
          <i class="stat-icon el-icon-trophy"></i>
          <h3>考试记录</h3>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ overviewData?.stats_overview?.exam_records?.completed || 0 }}</div>
          <p>完成考试数</p>
        </div>
        <div class="stat-footer">
          <div class="stat-item">
            <span class="label">平均分</span>
            <span class="value">{{ overviewData?.stats_overview?.exam_records?.average_score || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">完成率</span>
            <span class="value">{{ overviewData?.stats_overview?.exam_records?.completion_rate || 0 }}%</span>
          </div>
        </div>
      </el-card>

      <!-- 今日活跃度 -->
      <el-card shadow="hover" class="stat-card" :style="{ '--card-color': '#e74c3c' }">
        <div class="stat-header">
          <i class="stat-icon el-icon-data-line"></i>
          <h3>今日活跃度</h3>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ overviewData?.stats_overview?.today_activity?.new_exam_records || 0 }}</div>
          <p>新增考试记录</p>
        </div>
        <div class="stat-footer">
          <div class="stat-item">
            <span class="label">完成考试</span>
            <span class="value">{{ overviewData?.stats_overview?.today_activity?.completed_exams_today || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">答题数</span>
            <span class="value">{{ overviewData?.stats_overview?.today_activity?.total_answers_today || 0 }}</span>
          </div>
        </div>
      </el-card>

      <!-- 今日考试 -->
      <el-card shadow="hover" class="stat-card" :style="{ '--card-color': '#f39c12' }">
        <div class="stat-header">
          <i class="stat-icon el-icon-time"></i>
          <h3>今日考试</h3>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ overviewData?.stats_overview?.today_exams || 0 }}</div>
          <p>今日进行/结束的考试</p>
        </div>
        <div class="stat-footer">
          <div class="stat-item">
            <span class="label">状态</span>
            <el-tag 
              v-if="overviewData?.stats_overview?.today_exams > 0" 
              type="warning" 
              size="mini"
            >
              进行中
            </el-tag>
            <el-tag v-else type="success" size="mini">无考试</el-tag>
          </div>
        </div>
      </el-card>

      <!-- 查询性能 -->
      <el-card shadow="hover" class="stat-card" :style="{ '--card-color': '#1abc9c' }">
        <div class="stat-header">
          <i class="stat-icon el-icon-cpu"></i>
          <h3>系统性能</h3>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ overviewData?.performance?.query_time_ms || 0 }}</div>
          <p>查询耗时(ms)</p>
        </div>
        <div class="stat-footer">
          <div class="stat-item">
            <span class="label">更新时间</span>
            <span class="value">{{ formattedTimestamp }}</span>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 图表区域 -->
    <div class="charts-section">
      <!-- 第一行：分数趋势和分数分布 -->
      <div class="chart-row">
        <!-- 分数趋势图表 -->
        <el-card shadow="hover" class="chart-card">
          <div slot="header" class="chart-header">
            <h3>分数趋势分析</h3>
            <div class="chart-actions">
              <el-select v-model="selectedChartData" @change="handleScoreTrendChange" size="mini" style="width: 120px;">
                <el-option label="平均分" value="avg_score"></el-option>
                <el-option label="考试数量" value="exam_count"></el-option>
                <el-option label="活跃学生" value="student_count"></el-option>
              </el-select>
            </div>
          </div>
          <div class="chart-container">
            <!-- <div v-if="loading.scoreTrend" class="chart-loading">
              <i class="el-icon-loading"></i>
              <p>正在加载分数趋势数据...</p>
            </div>
            <div v-else-if="!scoreTrendData.trend_data || scoreTrendData.trend_data.length === 0" class="chart-empty">
              <i class="el-icon-data-analysis"></i>
              <p>暂无分数趋势数据</p>
            </div> -->
            <div ref="scoreTrendChart" style="width: 100%; height: 300px;"></div>
          </div>
        </el-card>

        <!-- 分数分布图表 -->
        <el-card shadow="hover" class="chart-card">
          <div slot="header" class="chart-header">
            <h3>分数分布统计</h3>
            <div class="chart-actions">
              <el-tag v-if="scoreDistributionData.statistics" type="info" size="mini">
                平均分: {{ scoreDistributionData.statistics.average_score }}
              </el-tag>
              <!-- 移除及格率显示 -->
            </div>
          </div>
          <div class="chart-container">
            <!-- <div v-if="loading.scoreDistribution" class="chart-loading">
              <i class="el-icon-loading"></i>
              <p>正在加载分数分布数据...</p>
            </div>
            <div v-else-if="!scoreDistributionData.distribution || scoreDistributionData.distribution.length === 0" class="chart-empty">
              <i class="el-icon-data-analysis"></i>
              <p>暂无分数分布数据</p>
            </div> -->
            <div ref="scoreDistributionChart" style="width: 100%; height: 300px;"></div>
          </div>
        </el-card>
      </div>

      <!-- 第二行：知识点分析和活跃度分析 -->
      <div class="chart-row">
        <!-- 知识点分析图表 -->
        <el-card shadow="hover" class="chart-card">
          <div slot="header" class="chart-header">
            <h3>知识点掌握情况</h3>
            <div class="chart-actions">
              <el-select v-model="knowledgeLimit" @change="handleKnowledgeLimitChange" size="mini" style="width: 100px;">
                <el-option label="前6个" :value="6"></el-option>
                <el-option label="前10个" :value="10"></el-option>
                <el-option label="前20个" :value="20"></el-option>
              </el-select>
            </div>
          </div>
          <div class="chart-container">
            <!-- <div v-if="loading.knowledgeAnalysis" class="chart-loading">
              <i class="el-icon-loading"></i>
              <p>正在加载知识点数据...</p>
            </div>
            <div v-else-if="!knowledgeAnalysisData.strongest_knowledge && !knowledgeAnalysisData.weakest_knowledge" class="chart-empty">
              <i class="el-icon-data-analysis"></i>
              <p>暂无知识点数据</p>
            </div> -->
            <div ref="knowledgeChart" style="width: 100%; height: 300px;"></div>
          </div>
        </el-card>

        <!-- 活跃度分析图表 -->
        <el-card shadow="hover" class="chart-card">
          <div slot="header" class="chart-header">
            <h3>学生活跃度分析</h3>
            <div class="chart-actions">
              <el-select v-model="selectedActivityView" @change="handleActivityViewChange" size="mini" style="width: 120px;">
                <el-option label="每日活跃度" value="daily"></el-option>
                <el-option label="24小时分布" value="hourly"></el-option>
              </el-select>
            </div>
          </div>
          <div class="chart-container">
            <!-- <div v-if="loading.activityAnalysis" class="chart-loading">
              <i class="el-icon-loading"></i>
              <p>正在加载活跃度数据...</p>
            </div>
            <div v-else-if="!activityAnalysisData.daily_activity && !activityAnalysisData.hourly_activity" class="chart-empty">
              <i class="el-icon-data-analysis"></i>
              <p>暂无活跃度数据</p>
            </div> -->
            <div ref="activityChart" style="width: 100%; height: 300px;"></div>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 优秀学生排行榜 -->
    <div class="ranking-section">
      <el-card shadow="hover" class="ranking-card">
        <div slot="header" class="ranking-header">
          <h3><i class="el-icon-medal"></i> 优秀学生排行榜</h3>
          <p class="ranking-subtitle">平均分排名前{{ overviewData?.top_performers?.count || 0 }}名学生</p>
        </div>
        
        <!-- 排行榜 -->
        <div v-if="loading.overview" class="ranking-loading">
          <i class="el-icon-loading"></i>
          <p>正在加载排行榜数据...</p>
        </div>
        
        <div v-else-if="!overviewData?.top_performers?.students || overviewData.top_performers.students.length === 0" class="empty-ranking">
          <i class="el-icon-warning-outline"></i>
          <p>暂无学生数据</p>
        </div>
        
        <div v-else>
          <div 
            v-for="(student, index) in overviewData.top_performers.students" 
            :key="student.student_id" 
            class="ranking-item"
            :class="{ 'first-place': index === 0, 'second-place': index === 1, 'third-place': index === 2 }"
          >
            <div class="student-rank">
              <span class="rank-number">{{ index + 1 }}</span>
              <div class="rank-medal" v-if="index < 3">
                <i class="el-icon-medal" :style="{ color: index === 0 ? '#f0c828' : (index === 1 ? '#c0c0c0' : '#cd7f32') }"></i>
              </div>
            </div>
            <div class="student-info">
              <div class="student-name">{{ student.name }}</div>
              <div class="student-details">
                <span class="student-account">{{ student.account }}</span>
                <span class="student-class">{{ student.class }}</span>
              </div>
            </div>
            <div class="student-score">
              <div class="score-value">{{ student.avg_score }}</div>
              <div class="score-label">平均分</div>
            </div>
            <div class="student-exam-count">
              <el-tag size="mini" type="info">考试: {{ student.exam_count }}</el-tag>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 知识点薄弱榜单 -->
      <el-card shadow="hover" class="ranking-card">
        <div slot="header" class="ranking-header">
          <h3><i class="el-icon-warning"></i> 薄弱知识点提醒</h3>
          <p class="ranking-subtitle">掌握率较低的知识点，需要重点关注</p>
        </div>
        
        <!-- 薄弱知识点 -->
        <div v-if="loading.knowledgeAnalysis" class="ranking-loading">
          <i class="el-icon-loading"></i>
          <p>正在加载知识点数据...</p>
        </div>
        
        <div v-else-if="!knowledgeAnalysisData.weakest_knowledge || knowledgeAnalysisData.weakest_knowledge.length === 0" class="empty-ranking">
          <i class="el-icon-warning-outline"></i>
          <p>暂无知识点数据</p>
        </div>
        
        <div v-else>
          <div 
            v-for="(knowledge, index) in knowledgeAnalysisData.weakest_knowledge" 
            :key="knowledge.knowledge_name" 
            class="knowledge-item"
          >
            <div class="knowledge-info">
              <div class="knowledge-name">{{ knowledge.knowledge_name }}</div>
              <div class="knowledge-stats">
                <span class="correct-rate">正确率: {{ knowledge.correct_rate }}%</span>
                <span class="question-count">题目: {{ knowledge.total_questions }}</span>
              </div>
            </div>
            <div class="knowledge-mastery">
              <el-progress 
                :percentage="knowledge.mastery_rate" 
                :color="getMasteryColor(knowledge.mastery_rate)"
                :show-text="false"
                style="width: 100px;"
              />
              <div class="mastery-level">{{ knowledge.level }}</div>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 页面底部 -->
    <div class="dashboard-footer">
      <div class="footer-content">
        <p>随机参数课堂测评系统 v1.7 数据中台 | © 2026 黄文瑞 毕业设计 | 最后更新: {{ formattedTimestamp }}</p>
        <p>备案号：<a href="https://beian.miit.gov.cn/">赣ICP备2026004031号-1</a></p>
        <!-- <p>当前用户: {{ overviewData?.user_info?.username }} ({{ overviewData?.user_info?.class || '未设置班级' }})</p> -->
        <p>当前用户: {{ overviewData?.user_info?.username }}</p>
      </div>
    </div>
  </div>
</template>

<script>
import echarts from '@/utils/echarts';
import {
  getTeacherOverview,
  getScoreTrend,
  getScoreDistribution,
  getKnowledgeAnalysis,
  getActivityAnalysis
} from '@/api/teacher_dashboard';

export default {
  name: 'TeacherDashboard',
  data() {
    return {
      // 时间范围
      activeTimeRange: '7days',
      showCustomDatePicker: false,
      customDateRange: [],
      
      // 加载状态
      loading: {
        overview: true,
        scoreTrend: false,
        scoreDistribution: false,
        knowledgeAnalysis: false,
        activityAnalysis: false
      },
      
      // 加载进度
      loadingProgress: 0,
      
      // 数据存储
      overviewData: {},
      scoreTrendData: {},
      scoreDistributionData: {},
      knowledgeAnalysisData: {},
      activityAnalysisData: {},
      
      // 图表实例
      scoreTrendChart: null,
      scoreDistributionChart: null,
      knowledgeChart: null,
      activityChart: null,
      
      // 选择器
      selectedChartData: 'avg_score',
      knowledgeLimit: 10,
      selectedActivityView: 'daily',
      
      // 刷新计时器
      refreshTimer: null,
      lastRefreshTime: null
    };
  },
  
  computed: {
    formattedTimestamp() {
      if (!this.overviewData.timestamp) return '--';
      const date = new Date(this.overviewData.timestamp);
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    }
  },
  
  created() {
    // 初始化加载数据
    this.loadAllData();
    
    // 设置定时刷新（每5分钟）
    // this.refreshTimer = setInterval(() => {
    //   this.refreshAllData();
    // }, 5 * 60 * 1000);
  },
  
  mounted() {
    // 监听窗口大小变化，重新渲染图表
    window.addEventListener('resize', this.handleResize);
  },
  
  beforeDestroy() {
    // 清除定时器
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
    }
    
    // 移除事件监听
    window.removeEventListener('resize', this.handleResize);
    
    // 销毁ECharts实例
    this.disposeCharts();
  },
  
  methods: {
    // 销毁所有图表实例
    disposeCharts() {
      if (this.scoreTrendChart) {
        this.scoreTrendChart.dispose();
        this.scoreTrendChart = null;
      }
      if (this.scoreDistributionChart) {
        this.scoreDistributionChart.dispose();
        this.scoreDistributionChart = null;
      }
      if (this.knowledgeChart) {
        this.knowledgeChart.dispose();
        this.knowledgeChart = null;
      }
      if (this.activityChart) {
        this.activityChart.dispose();
        this.activityChart = null;
      }
    },
    
    // 加载所有数据
    async loadAllData() {
      try {
        this.loadingProgress = 0;
        
        // 按顺序加载数据
        await this.loadOverviewData();
        this.loadingProgress = 20;
        
        // 并行加载其他数据
        await Promise.all([
          this.loadScoreTrendData(),
          this.loadScoreDistributionData(),
          this.loadKnowledgeAnalysisData(),
          this.loadActivityAnalysisData()
        ]);
        
        this.loadingProgress = 100;
      } catch (error) {
        console.error('加载数据失败:', error);
        this.$message.error('数据加载失败，请稍后重试');
      }
    },
    
    // 刷新所有数据
    async refreshAllData() {
      this.lastRefreshTime = new Date();
      
      // 重置加载状态
      Object.keys(this.loading).forEach(key => {
        this.loading[key] = true;
      });
      
      this.loadingProgress = 0;
      
      try {
        await this.loadAllData();
        this.$message.success('数据已刷新');
      } catch (error) {
        console.error('刷新数据失败:', error);
        this.$message.error('数据刷新失败');
      }
    },
    
    // 加载概览数据
    async loadOverviewData() {
      this.loading.overview = true;
      try {
        const response = await getTeacherOverview();
        
        // 修正：使用 response.data.success
        if (response.data && response.data.success) {
          this.overviewData = response.data.data;
        } else {
          this.$message.error(response.data?.message || '获取概览数据失败');
        }
      } catch (error) {
        console.error('获取概览数据失败:', error);
        this.$message.error('获取概览数据失败');
      } finally {
        this.loading.overview = false;
      }
    },
    
    // 加载分数趋势数据
    async loadScoreTrendData() {
      this.loading.scoreTrend = true;
      try {
        const params = this.getTimeRangeParams();
        const response = await getScoreTrend(params);
        
        // 修正：使用 response.data.success
        if (response.data && response.data.success) {
          this.scoreTrendData = response.data.data;
          this.$nextTick(() => {
            this.renderScoreTrendChart();
          });
        } else {
          this.$message.error(response.data?.message || '获取分数趋势失败');
        }
      } catch (error) {
        console.error('获取分数趋势失败:', error);
        this.$message.error('获取分数趋势失败');
      } finally {
        this.loading.scoreTrend = false;
      }
    },
    
    // 加载分数分布数据
    async loadScoreDistributionData() {
      this.loading.scoreDistribution = true;
      try {
        const response = await getScoreDistribution();
        
        // 修正：使用 response.data.success
        if (response.data && response.data.success) {
          this.scoreDistributionData = response.data.data;
          this.$nextTick(() => {
            this.renderScoreDistributionChart();
          });
        } else {
          this.$message.error(response.data?.message || '获取分数分布失败');
        }
      } catch (error) {
        console.error('获取分数分布失败:', error);
        this.$message.error('获取分数分布失败');
      } finally {
        this.loading.scoreDistribution = false;
      }
    },
    
    // 加载知识点分析数据
    async loadKnowledgeAnalysisData() {
      this.loading.knowledgeAnalysis = true;
      try {
        const response = await getKnowledgeAnalysis(this.knowledgeLimit);
        
        // 修正：使用 response.data.success
        if (response.data && response.data.success) {
          this.knowledgeAnalysisData = response.data.data;
          this.$nextTick(() => {
            this.renderKnowledgeChart();
          });
        } else {
          this.$message.error(response.data?.message || '获取知识点分析失败');
        }
      } catch (error) {
        console.error('获取知识点分析失败:', error);
        this.$message.error('获取知识点分析失败');
      } finally {
        this.loading.knowledgeAnalysis = false;
      }
    },
    
    // 加载活跃度分析数据
    async loadActivityAnalysisData() {
      this.loading.activityAnalysis = true;
      try {
        const params = this.getTimeRangeParams();
        const response = await getActivityAnalysis(params);
        
        // 修正：使用 response.data.success
        if (response.data && response.data.success) {
          this.activityAnalysisData = response.data.data;
          this.$nextTick(() => {
            this.renderActivityChart();
          });
        } else {
          this.$message.error(response.data?.message || '获取活跃度分析失败');
        }
      } catch (error) {
        console.error('获取活跃度分析失败:', error);
        this.$message.error('获取活跃度分析失败');
      } finally {
        this.loading.activityAnalysis = false;
      }
    },
    
    // 获取时间范围参数
    getTimeRangeParams() {
      if (this.activeTimeRange === '7days') {
        return { days: 7 };
      } else if (this.activeTimeRange === '30days') {
        return { days: 30 };
      } else if (this.activeTimeRange === 'custom' && this.customDateRange?.length === 2) {
        return {
          start_date: this.customDateRange[0],
          end_date: this.customDateRange[1]
        };
      }
      return { days: 7 };
    },
    
    // 改变时间范围
    changeTimeRange(range) {
      this.activeTimeRange = range;
      this.loadScoreTrendData();
      this.loadActivityAnalysisData();
    },
    
    // 应用自定义日期范围
    applyCustomDateRange() {
      if (this.customDateRange?.length === 2) {
        this.activeTimeRange = 'custom';
        this.showCustomDatePicker = false;
        this.loadScoreTrendData();
        this.loadActivityAnalysisData();
      } else {
        this.$message.warning('请选择完整的日期范围');
      }
    },
    
    // 获取掌握率颜色
    getMasteryColor(masteryRate) {
      if (masteryRate >= 90) return '#2ecc71'; // 精通
      if (masteryRate >= 80) return '#3498db'; // 熟练
      if (masteryRate >= 70) return '#f39c12'; // 良好
      if (masteryRate >= 60) return '#e67e22'; // 一般
      return '#e74c3c'; // 生疏
    },
    
    // 分数趋势数据选择变化
    handleScoreTrendChange() {
      if (this.scoreTrendChart && this.scoreTrendData.trend_data) {
        this.renderScoreTrendChart();
      }
    },
    
    // 知识点限制变化
    handleKnowledgeLimitChange() {
      this.loadKnowledgeAnalysisData();
    },
    
    // 活跃度视图变化
    handleActivityViewChange() {
      if (this.activityChart && (this.activityAnalysisData.daily_activity || this.activityAnalysisData.hourly_activity)) {
        this.renderActivityChart();
      }
    },
    
    // 渲染分数趋势图表
    renderScoreTrendChart() {
      // 检查DOM元素是否存在
      if (!this.$refs.scoreTrendChart) {
        console.log('scoreTrendChart DOM元素不存在');
        return;
      }
      
      // 检查数据是否存在
      if (!this.scoreTrendData.trend_data || this.scoreTrendData.trend_data.length === 0) {
        console.log('分数趋势数据为空');
        return;
      }
      
      console.log('开始渲染分数趋势图表，数据:', this.scoreTrendData.trend_data);
      
      // 销毁旧的图表实例
      if (this.scoreTrendChart) {
        this.scoreTrendChart.dispose();
      }
      
      try {
        // 初始化图表
        this.scoreTrendChart = echarts.init(this.$refs.scoreTrendChart);
        
        const trendData = this.scoreTrendData.trend_data;
        const dates = trendData.map(item => {
          const date = new Date(item.date);
          return `${date.getMonth() + 1}/${date.getDate()}`;
        });
        
        const avgScores = trendData.map(item => item.avg_score || 0);
        const examCounts = trendData.map(item => item.exam_count || 0);
        const studentCounts = trendData.map(item => item.student_count || 0);
        
        let seriesData = [];
        let yAxis = [];
        
        if (this.selectedChartData === 'avg_score') {
          seriesData = [{
            name: '平均分',
            type: 'line',
            data: avgScores,
            smooth: true,
            lineStyle: {
              color: '#3498db',
              width: 3
            },
            itemStyle: {
              color: '#3498db',
            },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(52, 152, 219, 0.5)' },
                { offset: 1, color: 'rgba(52, 152, 219, 0.1)' }
              ])
            }
          }];
          
          yAxis = [{
            type: 'value',
            name: '平均分',
            axisLabel: {
              formatter: '{value} 分'
            }
          }];
        } else if (this.selectedChartData === 'exam_count') {
          seriesData = [{
            name: '考试数量',
            type: 'bar',
            data: examCounts,
            barWidth: '60%',
            itemStyle: {
              color: '#2ecc71'
            }
          }];
          
          yAxis = [{
            type: 'value',
            name: '考试数量',
            axisLabel: {
              formatter: '{value} 次'
            }
          }];
        } else {
          seriesData = [{
            name: '活跃学生',
            type: 'line',
            data: studentCounts,
            smooth: true,
            lineStyle: {
              color: '#e74c3c',
              width: 3
            },
            itemStyle: {
              color: '#e74c3c'
            }
          }];
          
          yAxis = [{
            type: 'value',
            name: '活跃学生数',
            axisLabel: {
              formatter: '{value} 人'
            }
          }];
        }
        
        const option = {
          tooltip: {
            trigger: 'axis',
            axisPointer: {
              type: 'cross',
              crossStyle: {
                color: '#999'
              }
            }
          },
          legend: {
            data: [seriesData[0].name]
          },
          grid: {
            left: '3%',
            right: '4%',
            bottom: '15%',
            containLabel: true
          },
          xAxis: [
            {
              type: 'category',
              data: dates,
              axisPointer: {
                type: 'shadow'
              }
            }
          ],
          yAxis: yAxis,
          series: seriesData
        };
        
        this.scoreTrendChart.setOption(option);
        console.log('分数趋势图表渲染完成');
      } catch (error) {
        console.error('渲染分数趋势图表失败:', error);
      }
    },
    
    // 渲染分数分布图表
    renderScoreDistributionChart() {
      // 检查DOM元素是否存在
      if (!this.$refs.scoreDistributionChart) {
        console.log('scoreDistributionChart DOM元素不存在');
        return;
      }
      
      // 检查数据是否存在
      if (!this.scoreDistributionData.distribution || this.scoreDistributionData.distribution.length === 0) {
        console.log('分数分布数据为空');
        return;
      }
      
      console.log('开始渲染分数分布图表，数据:', this.scoreDistributionData.distribution);
      
      // 销毁旧的图表实例
      if (this.scoreDistributionChart) {
        this.scoreDistributionChart.dispose();
      }
      
      try {
        // 初始化图表
        this.scoreDistributionChart = echarts.init(this.$refs.scoreDistributionChart);
        
        const distribution = this.scoreDistributionData.distribution;
        const categories = distribution.map(item => item.range);
        const data = distribution.map(item => ({
          value: item.count || 0,
          percentage: item.percentage || 0
        }));
        
        const option = {
          tooltip: {
            trigger: 'item',
            formatter: function(params) {
              return `${params.name}<br/>人数: ${params.data.value} (${params.data.percentage}%)`;
            }
          },
          grid: {
            left: '3%',
            right: '4%',
            bottom: '3%',
            containLabel: true
          },
          xAxis: {
            type: 'category',
            data: categories,
            axisLabel: {
              interval: 0,
              rotate: 0
            }
          },
          yAxis: {
            type: 'value',
            name: '人数'
          },
          series: [
            {
              name: '分数分布',
              type: 'bar',
              barWidth: '60%',
              data: data,
              itemStyle: {
                color: function(params) {
                  const colorList = ['#e74c3c', '#f39c12', '#3498db', '#2ecc71', '#9b59b6'];
                  return colorList[params.dataIndex] || '#9b59b6';
                }
              },
              label: {
                show: true,
                position: 'top',
                formatter: '{c}人'
              }
            }
          ]
        };
        
        this.scoreDistributionChart.setOption(option);
        console.log('分数分布图表渲染完成');
      } catch (error) {
        console.error('渲染分数分布图表失败:', error);
      }
    },
    
    // 渲染知识点图表
    renderKnowledgeChart() {
      // 检查DOM元素是否存在
      if (!this.$refs.knowledgeChart) {
        console.log('knowledgeChart DOM元素不存在');
        return;
      }
      
      // 检查数据是否存在
      if (!this.knowledgeAnalysisData.strongest_knowledge && !this.knowledgeAnalysisData.weakest_knowledge) {
        console.log('知识点数据为空');
        return;
      }
      
      console.log('开始渲染知识点图表，数据-最强:', this.knowledgeAnalysisData.strongest_knowledge, '最弱:', this.knowledgeAnalysisData.weakest_knowledge);
      
      // 销毁旧的图表实例
      if (this.knowledgeChart) {
        this.knowledgeChart.dispose();
      }
      
      try {
        // 初始化图表
        this.knowledgeChart = echarts.init(this.$refs.knowledgeChart);
        
        // 合并最强和最弱知识点
        const weakest = this.knowledgeAnalysisData.weakest_knowledge || [];
        const strongest = this.knowledgeAnalysisData.strongest_knowledge || [];
        
        // 确保数据是数组
        if (!Array.isArray(weakest) || !Array.isArray(strongest)) {
          console.error('知识点数据格式不正确');
          return;
        }
        
        const allKnowledge = [...weakest, ...strongest];
        
        if (allKnowledge.length === 0) {
          console.log('合并后的知识点数据为空');
          return;
        }
        
        const categories = allKnowledge.map(item => item.knowledge_name || '未知知识点');
        const data = allKnowledge.map(item => ({
          value: item.mastery_rate || 0,
          level: item.level || '未掌握'
        }));
        
        const option = {
          tooltip: {
            trigger: 'axis',
            axisPointer: {
              type: 'shadow'
            },
            formatter: function(params) {
              const index = params[0].dataIndex;
              const item = allKnowledge[index];
              return `${item.knowledge_name}<br/>掌握率: ${item.mastery_rate || 0}%<br/>等级: ${item.level || '未掌握'}<br/>正确率: ${item.correct_rate || 0}%`;
            }
          },
          grid: {
            left: '3%',
            right: '4%',
            bottom: '3%',
            top: '3%',
            containLabel: true
          },
          xAxis: {
            type: 'value',
            min: 0,
            max: 100,
            axisLabel: {
              formatter: '{value}%'
            }
          },
          yAxis: {
            type: 'category',
            data: categories,
            axisLabel: {
              interval: 0
            }
          },
          series: [
            {
              name: '掌握率',
              type: 'bar',
              data: data,
              label: {
                show: true,
                position: 'right',
                formatter: '{c}%'
              },
              itemStyle: {
                color: function(params) {
                  const masteryRate = params.data.value || 0;
                  if (masteryRate >= 90) return '#2ecc71';
                  if (masteryRate >= 80) return '#3498db';
                  if (masteryRate >= 70) return '#f39c12';
                  if (masteryRate >= 60) return '#e67e22';
                  return '#e74c3c';
                }
              }
            }
          ]
        };
        
        this.knowledgeChart.setOption(option);
        console.log('知识点图表渲染完成');
      } catch (error) {
        console.error('渲染知识点图表失败:', error);
      }
    },
    
    // 渲染活跃度图表
    renderActivityChart() {
      // 检查DOM元素是否存在
      if (!this.$refs.activityChart) {
        console.log('activityChart DOM元素不存在');
        return;
      }
      
      console.log('开始渲染活跃度图表，视图:', this.selectedActivityView, '数据:', this.activityAnalysisData);
      
      // 销毁旧的图表实例
      if (this.activityChart) {
        this.activityChart.dispose();
      }
      
      try {
        // 初始化图表
        this.activityChart = echarts.init(this.$refs.activityChart);
        
        let option;
        
        if (this.selectedActivityView === 'daily') {
          // 每日活跃度图表
          const dailyActivity = this.activityAnalysisData.daily_activity || [];
          
          if (dailyActivity.length === 0) {
            console.log('每日活跃度数据为空');
            return;
          }
          
          const dates = dailyActivity.map(item => {
            const date = new Date(item.date);
            return `${date.getMonth() + 1}/${date.getDate()}`;
          });
          
          const activeStudents = dailyActivity.map(item => item.active_students || 0);
          const examCounts = dailyActivity.map(item => item.exam_count || 0);
          
          option = {
            tooltip: {
              trigger: 'axis',
              axisPointer: {
                type: 'cross',
                crossStyle: {
                  color: '#999'
                }
              }
            },
            legend: {
              data: ['活跃学生', '考试数量']
            },
            grid: {
              left: '3%',
              right: '4%',
              bottom: '15%',
              containLabel: true
            },
            xAxis: [
              {
                type: 'category',
                data: dates,
                axisPointer: {
                  type: 'shadow'
                }
              }
            ],
            yAxis: [
              {
                type: 'value',
                name: '活跃学生',
                axisLabel: {
                  formatter: '{value} 人'
                }
              },
              {
                type: 'value',
                name: '考试数量',
                axisLabel: {
                  formatter: '{value} 次'
                }
              }
            ],
            series: [
              {
                name: '活跃学生',
                type: 'line',
                yAxisIndex: 0,
                data: activeStudents,
                smooth: true,
                lineStyle: {
                  color: '#3498db',
                  width: 3
                },
                itemStyle: {
                  color: '#3498db'
                }
              },
              {
                name: '考试数量',
                type: 'bar',
                yAxisIndex: 1,
                data: examCounts,
                barWidth: '60%',
                itemStyle: {
                  color: '#e74c3c'
                }
              }
            ]
          };
        } else {
          // 24小时活跃度图表
          const hourlyActivity = this.activityAnalysisData.hourly_activity || [];
          
          if (hourlyActivity.length === 0) {
            console.log('24小时活跃度数据为空');
            return;
          }
          
          const hours = hourlyActivity.map(item => item.hour || '00:00');
          const counts = hourlyActivity.map(item => item.count || 0);
          
          option = {
            tooltip: {
              trigger: 'axis',
              axisPointer: {
                type: 'shadow'
              }
            },
            grid: {
              left: '3%',
              right: '4%',
              bottom: '3%',
              containLabel: true
            },
            xAxis: {
              type: 'category',
              data: hours
            },
            yAxis: {
              type: 'value',
              name: '活动次数'
            },
            series: [
              {
                name: '活动次数',
                type: 'bar',
                barWidth: '60%',
                data: counts,
                itemStyle: {
                  color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: '#3498db' },
                    { offset: 1, color: '#2ecc71' }
                  ])
                },
                label: {
                  show: true,
                  position: 'top',
                  formatter: '{c}'
                }
              }
            ]
          };
        }
        
        this.activityChart.setOption(option);
        console.log('活跃度图表渲染完成');
      } catch (error) {
        console.error('渲染活跃度图表失败:', error);
      }
    },
    
    // 处理窗口大小变化
    handleResize() {
      if (this.scoreTrendChart) {
        this.scoreTrendChart.resize();
      }
      if (this.scoreDistributionChart) {
        this.scoreDistributionChart.resize();
      }
      if (this.knowledgeChart) {
        this.knowledgeChart.resize();
      }
      if (this.activityChart) {
        this.activityChart.resize();
      }
    }
  }
};
</script>

<style scoped>
/* 样式保持不变，同之前的代码 */
.teacher-dashboard {
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  min-height: 100vh;
}

/* 头部样式 */
.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 20px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.header-title h1 {
  margin: 0;
  font-size: 24px;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-title h1 i {
  color: #3498db;
}

.header-subtitle {
  margin: 8px 0 0 0;
  color: #7f8c8d;
  font-size: 14px;
}

.header-actions {
  display: flex;
  gap: 15px;
  align-items: center;
}

/* 加载指示器 */
.loading-indicator {
  margin-bottom: 20px;
  padding: 20px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  text-align: center;
}

.loading-indicator p {
  margin-top: 10px;
  color: #7f8c8d;
  font-size: 14px;
}

/* 概览卡片样式 */
.overview-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  border-radius: 12px;
  border: none;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.stat-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: var(--card-color);
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15) !important;
}

.stat-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.stat-icon {
  font-size: 24px;
  color: var(--card-color);
  margin-right: 10px;
}

.stat-header h3 {
  margin: 0;
  font-size: 16px;
  color: #2c3e50;
  font-weight: 600;
}

.stat-content {
  margin-bottom: 20px;
}

.stat-number {
  font-size: 36px;
  font-weight: 700;
  color: var(--card-color);
  line-height: 1;
  margin-bottom: 8px;
}

.stat-content p {
  margin: 0;
  color: #7f8c8d;
  font-size: 14px;
}

.stat-footer {
  display: flex;
  justify-content: space-between;
  padding-top: 15px;
  border-top: 1px solid #f0f0f0;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-item .label {
  font-size: 12px;
  color: #95a5a6;
  margin-bottom: 4px;
}

.stat-item .value {
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
}

/* 图表区域样式 */
.charts-section {
  margin-bottom: 30px;
}

.chart-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

@media (max-width: 1200px) {
  .chart-row {
    grid-template-columns: 1fr;
  }
}

.chart-card {
  border-radius: 12px;
  border: none;
  transition: all 0.3s ease;
}

.chart-card:hover {
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1) !important;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 20px 10px;
}

.chart-header h3 {
  margin: 0;
  font-size: 18px;
  color: #2c3e50;
  font-weight: 600;
}

.chart-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.chart-container {
  padding: 0 20px 20px;
  min-height: 320px;
  position: relative;
}

.chart-loading, .chart-empty {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #7f8c8d;
  font-size: 16px;
}

.chart-loading i, .chart-empty i {
  font-size: 48px;
  margin-bottom: 15px;
  color: #bdc3c7;
}

.chart-loading i {
  color: #3498db;
  animation: spin 2s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 排行榜样式 */
.ranking-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 30px;
}

@media (max-width: 1200px) {
  .ranking-section {
    grid-template-columns: 1fr;
  }
}

.ranking-card {
  border-radius: 12px;
  border: none;
  transition: all 0.3s ease;
}

.ranking-card:hover {
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1) !important;
}

.ranking-header {
  padding: 20px 20px 10px;
}

.ranking-header h3 {
  margin: 0;
  font-size: 18px;
  color: #2c3e50;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.ranking-header h3 i {
  color: #f0c828;
}

.ranking-subtitle {
  margin: 8px 0 0 0;
  color: #7f8c8d;
  font-size: 13px;
}

.ranking-loading {
  padding: 40px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #7f8c8d;
}

.ranking-loading i {
  font-size: 36px;
  margin-bottom: 15px;
  color: #3498db;
  animation: spin 2s linear infinite;
}

/* 学生排行榜样式 */
.ranking-item {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid #f0f0f0;
  transition: all 0.2s ease;
}

.ranking-item:hover {
  background-color: #f8f9fa;
}

.ranking-item:last-child {
  border-bottom: none;
}

.ranking-item.first-place {
  background: linear-gradient(90deg, rgba(240, 200, 40, 0.1) 0%, rgba(240, 200, 40, 0.05) 100%);
  border-radius: 8px;
  margin: 5px;
}

.ranking-item.second-place {
  background: linear-gradient(90deg, rgba(192, 192, 192, 0.1) 0%, rgba(192, 192, 192, 0.05) 100%);
  border-radius: 8px;
  margin: 5px;
}

.ranking-item.third-place {
  background: linear-gradient(90deg, rgba(205, 127, 50, 0.1) 0%, rgba(205, 127, 50, 0.05) 100%);
  border-radius: 8px;
  margin: 5px;
}

.student-rank {
  position: relative;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 15px;
}

.rank-number {
  font-size: 18px;
  font-weight: 700;
  color: #2c3e50;
}

.rank-medal {
  position: absolute;
  top: -5px;
  right: -5px;
  font-size: 20px;
}

.student-info {
  flex: 1;
}

.student-name {
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 4px;
}

.student-details {
  display: flex;
  gap: 15px;
  font-size: 13px;
  color: #7f8c8d;
}

.student-score {
  text-align: center;
  margin-right: 20px;
}

.score-value {
  font-size: 24px;
  font-weight: 700;
  color: #2ecc71;
  line-height: 1;
}

.score-label {
  font-size: 12px;
  color: #95a5a6;
  margin-top: 4px;
}

.student-exam-count {
  min-width: 80px;
  text-align: right;
}

/* 知识点排行榜样式 */
.knowledge-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 15px 20px;
  border-bottom: 1px solid #f0f0f0;
  transition: all 0.2s ease;
}

.knowledge-item:hover {
  background-color: #f8f9fa;
}

.knowledge-item:last-child {
  border-bottom: none;
}

.knowledge-name {
  font-size: 15px;
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 4px;
}

.knowledge-stats {
  display: flex;
  gap: 15px;
  font-size: 13px;
  color: #7f8c8d;
}

.knowledge-mastery {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: 120px;
}

.mastery-level {
  font-size: 12px;
  font-weight: 600;
  color: #7f8c8d;
  text-transform: uppercase;
  letter-spacing: 1px;
}

/* 空状态样式 */
.empty-ranking {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: #bdc3c7;
}

.empty-ranking i {
  font-size: 48px;
  margin-bottom: 15px;
}

.empty-ranking p {
  margin: 0;
  font-size: 16px;
  color: #95a5a6;
}

/* 页面底部样式 */
.dashboard-footer {
  padding: 20px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  text-align: center;
}

.footer-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #7f8c8d;
  font-size: 14px;
}

.footer-content p {
  margin: 0;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .dashboard-header {
    flex-direction: column;
    gap: 20px;
    align-items: stretch;
  }
  
  .header-actions {
    flex-direction: column;
  }
  
  .overview-cards {
    grid-template-columns: 1fr;
  }
  
  .chart-row {
    grid-template-columns: 1fr;
  }
  
  .ranking-section {
    grid-template-columns: 1fr;
  }
  
  .footer-content {
    flex-direction: column;
    gap: 10px;
  }
}
</style>