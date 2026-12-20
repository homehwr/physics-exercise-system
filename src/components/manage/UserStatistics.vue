<template>
  <div class="user-statistics-container">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="page-title-wrap">
        <h2 class="page-title">用户统计</h2>
        <span class="page-subtitle">用户构成、学习活跃度与数据质量总览</span>
      </div>
      <div class="header-actions">
        <el-radio-group v-model="days" size="small" @change="handleDaysChange">
          <el-radio-button :label="7">近 7 天</el-radio-button>
          <el-radio-button :label="30">近 30 天</el-radio-button>
          <el-radio-button :label="90">近 90 天</el-radio-button>
        </el-radio-group>
        <el-button icon="el-icon-refresh" @click="fetchStatistics">刷新</el-button>
      </div>
    </div>

    <div v-loading="loading" class="statistics-body">
      <!-- 更新时间 -->
      <div v-if="generatedAt" class="generated-tip">
        <i class="el-icon-time"></i>
        数据更新于 {{ generatedAt }}
        <el-tag size="mini" type="info" style="margin-left: 8px;">
          {{ scope === 'all' ? '全部用户' : '仅学生' }}
        </el-tag>
      </div>

      <!-- 核心指标卡 -->
      <div class="cards-section">
        <div
          v-for="card in cards"
          :key="card.key"
          class="stat-card"
          :style="{ borderLeftColor: card.color }"
        >
          <div class="stat-icon" :style="{ backgroundColor: card.color }">
            <i :class="card.icon"></i>
          </div>
          <div class="stat-body">
            <div class="stat-value">
              {{ formatCardValue(card.value) }}
              <span class="stat-unit">{{ card.unit }}</span>
            </div>
            <div class="stat-label">{{ card.label }}</div>
            <div v-if="getCardSub(card)" class="stat-sub">{{ getCardSub(card) }}</div>
          </div>
        </div>
      </div>

      <!-- 图表区 -->
      <div class="charts-grid">
        <el-card class="chart-card" shadow="hover">
          <div slot="header" class="chart-header">
            <span>角色分布</span>
            <el-tag size="mini">玫瑰图</el-tag>
          </div>
          <div ref="roleChart" style="width: 100%; height: 300px;"></div>
          <div v-if="!hasData(roleDistribution)" class="chart-empty">暂无数据</div>
        </el-card>

        <el-card class="chart-card" shadow="hover">
          <div slot="header" class="chart-header">
            <span>性别分布</span>
            <el-tag size="mini">环形图</el-tag>
          </div>
          <div ref="genderChart" style="width: 100%; height: 300px;"></div>
          <div v-if="!hasData(genderDistribution)" class="chart-empty">暂无数据</div>
        </el-card>

        <el-card class="chart-card" shadow="hover">
          <div slot="header" class="chart-header">
            <span>年级分布</span>
            <el-tag size="mini">柱状图</el-tag>
          </div>
          <div ref="gradeChart" style="width: 100%; height: 300px;"></div>
          <div v-if="!hasData(gradeDistribution)" class="chart-empty">暂无数据</div>
        </el-card>

        <el-card class="chart-card" shadow="hover">
          <div slot="header" class="chart-header">
            <span>班级人数 Top10</span>
            <el-tag size="mini">共 {{ classTotal }} 个班级</el-tag>
          </div>
          <div ref="classChart" style="width: 100%; height: 300px;"></div>
          <div v-if="!hasData(classDistribution)" class="chart-empty">暂无数据</div>
        </el-card>

        <el-card class="chart-card span-2" shadow="hover">
          <div slot="header" class="chart-header">
            <span>学习活跃趋势</span>
            <el-tag size="mini">近 {{ days }} 天 · 堆叠面积图</el-tag>
          </div>
          <div ref="trendChart" style="width: 100%; height: 320px;"></div>
          <div v-if="!activityTrend.length" class="chart-empty">暂无数据</div>
        </el-card>

        <el-card class="chart-card" shadow="hover">
          <div slot="header" class="chart-header">
            <span>学生参与度分布</span>
            <el-tag size="mini">考试 + 测评</el-tag>
          </div>
          <div ref="engagementChart" style="width: 100%; height: 300px;"></div>
          <div v-if="!hasData(engagementDistribution)" class="chart-empty">暂无数据</div>
        </el-card>

        <el-card class="chart-card" shadow="hover">
          <div slot="header" class="chart-header">
            <span>资料完善度</span>
            <el-tag size="mini">填写率</el-tag>
          </div>
          <div ref="completenessChart" style="width: 100%; height: 300px;"></div>
          <div v-if="!hasData(completeness)" class="chart-empty">暂无数据</div>
        </el-card>
      </div>

      <!-- 活跃学生榜 -->
      <el-card class="table-card" shadow="hover">
        <div slot="header" class="chart-header">
          <span>活跃学生榜 Top10</span>
          <el-tag size="mini">按 考试 + 测评 参与次数排序</el-tag>
        </div>
        <el-table
          :data="topActiveStudents"
          stripe
          size="small"
          :header-cell-style="{ background: '#f5f7fa', color: '#606266' }"
        >
          <el-table-column type="index" label="排名" width="70" align="center">
            <template slot-scope="scope">
              <el-tag v-if="scope.$index === 0" type="danger" size="mini">1</el-tag>
              <el-tag v-else-if="scope.$index === 1" type="warning" size="mini">2</el-tag>
              <el-tag v-else-if="scope.$index === 2" size="mini">3</el-tag>
              <span v-else>{{ scope.$index + 1 }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="username" label="姓名" width="110"></el-table-column>
          <el-table-column prop="account" label="学号" width="130"></el-table-column>
          <el-table-column prop="real_class" label="班级" min-width="150">
            <template slot-scope="scope">
              <span>{{ scope.row.real_class || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="exam_count" label="考试次数" width="100" align="center"></el-table-column>
          <el-table-column prop="quick_count" label="测评次数" width="100" align="center"></el-table-column>
          <el-table-column prop="engagement" label="总参与" width="100" align="center">
            <template slot-scope="scope">
              <el-tag size="mini" type="primary">{{ scope.row.engagement }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="平均得分" width="170">
            <template slot-scope="scope">
              <template v-if="scope.row.avg_score !== null && scope.row.avg_score !== undefined">
                <el-progress
                  :percentage="normalizePercent(scope.row.avg_score)"
                  :stroke-width="12"
                  text-inside
                  :color="scoreColor(scope.row.avg_score)"
                ></el-progress>
              </template>
              <span v-else class="muted-text">暂无成绩</span>
            </template>
          </el-table-column>
        </el-table>
        <div v-if="!topActiveStudents.length" class="table-empty">近 {{ days }} 天内暂无学生参与记录</div>
      </el-card>

      <!-- 班级明细 -->
      <el-card class="table-card" shadow="hover">
        <div slot="header" class="chart-header">
          <span>班级明细</span>
          <el-tag size="mini">按人数排序</el-tag>
        </div>
        <el-table
          :data="classDetail"
          stripe
          size="small"
          :header-cell-style="{ background: '#f5f7fa', color: '#606266' }"
        >
          <el-table-column prop="real_class" label="班级" min-width="160"></el-table-column>
          <el-table-column prop="student_count" label="人数" width="90" align="center"></el-table-column>
          <el-table-column label="性别构成" width="160" align="center">
            <template slot-scope="scope">
              <span class="gender-male">男 {{ scope.row.male_count }}</span>
              <span class="gender-split">/</span>
              <span class="gender-female">女 {{ scope.row.female_count }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="joined_students" label="已参与人数" width="110" align="center"></el-table-column>
          <el-table-column label="参与率" width="170">
            <template slot-scope="scope">
              <el-progress
                :percentage="normalizePercent(scope.row.join_rate)"
                :stroke-width="12"
                :color="joinRateColor(scope.row.join_rate)"
              ></el-progress>
            </template>
          </el-table-column>
          <el-table-column prop="record_count" label="有效答卷" width="100" align="center"></el-table-column>
          <el-table-column label="平均得分" width="120" align="center">
            <template slot-scope="scope">
              <span v-if="scope.row.avg_score !== null && scope.row.avg_score !== undefined"
                    :style="{ color: scoreColor(scope.row.avg_score), fontWeight: 600 }">
                {{ scope.row.avg_score }}
              </span>
              <span v-else class="muted-text">—</span>
            </template>
          </el-table-column>
        </el-table>
        <div v-if="!classDetail.length" class="table-empty">暂无班级数据</div>
      </el-card>

      <!-- 教师贡献榜（仅管理员） -->
      <el-card v-if="teacherContribution.length" class="table-card" shadow="hover">
        <div slot="header" class="chart-header">
          <span>教师贡献榜</span>
          <el-tag size="mini">合计创建量排序</el-tag>
        </div>
        <el-table
          :data="teacherContribution"
          stripe
          size="small"
          :header-cell-style="{ background: '#f5f7fa', color: '#606266' }"
        >
          <el-table-column type="index" label="#" width="60" align="center"></el-table-column>
          <el-table-column prop="username" label="姓名" width="130"></el-table-column>
          <el-table-column prop="account" label="账号" width="140"></el-table-column>
          <el-table-column prop="exam_papers" label="创建试卷" width="110" align="center"></el-table-column>
          <el-table-column prop="templates" label="创建题目" width="110" align="center"></el-table-column>
          <el-table-column label="合计" width="180">
            <template slot-scope="scope">
              <el-progress
                :percentage="normalizePercent(contributionPercent(scope.row.total))"
                :stroke-width="12"
                text-inside
                :label="String(scope.row.total)"
              ></el-progress>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>
  </div>
</template>

<script>
import echarts, { getChartInstance } from '@/utils/echarts'

// 图表配色（浅色主题）
const PALETTE = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399', '#8B5CF6', '#36CFC9', '#FF9C6E']
const AXIS_COLOR = '#909399'
const TEXT_COLOR = '#606266'
const SPLIT_COLOR = '#EBEEF5'

export default {
  name: 'UserStatistics',

  data() {
    return {
      loading: false,
      days: 30,
      generatedAt: '',
      scope: '',

      cards: [],
      roleDistribution: [],
      genderDistribution: [],
      gradeDistribution: [],
      classDistribution: [],
      classTotal: 0,
      activityTrend: [],
      engagementDistribution: [],
      completeness: [],
      topActiveStudents: [],
      teacherContribution: [],
      classDetail: [],

      charts: {
        role: null,
        gender: null,
        grade: null,
        klass: null,
        trend: null,
        engagement: null,
        completeness: null
      },

      resizeTimer: null
    }
  },

  mounted() {
    this.fetchStatistics()
    window.addEventListener('resize', this.handleResize)
  },

  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
    if (this.resizeTimer) clearTimeout(this.resizeTimer)
    this.disposeCharts()
  },

  methods: {
    // ---------- 数据获取 ----------
    async fetchStatistics() {
      this.loading = true
      try {
        const token = localStorage.getItem('token')
        const response = await this.$axios.get('/user/statistics', {
          headers: { 'Authorization': `Bearer ${token}` },
          params: { days: this.days }
        })

        const data = response.data || {}
        if (data.success === false) {
          throw new Error(data.message || '获取统计数据失败')
        }

        this.generatedAt = data.generated_at || ''
        this.scope = data.scope || ''
        this.cards = data.cards || []
        this.roleDistribution = data.role_distribution || []
        this.genderDistribution = data.gender_distribution || []
        this.gradeDistribution = data.grade_distribution || []
        this.classDistribution = data.class_distribution || []
        this.classTotal = data.class_total || 0
        this.activityTrend = data.activity_trend || []
        this.engagementDistribution = data.engagement_distribution || []
        this.completeness = data.completeness || []
        this.topActiveStudents = data.top_active_students || []
        this.teacherContribution = data.teacher_contribution || []
        this.classDetail = data.class_detail || []

        this.$nextTick(() => {
          this.renderAllCharts()
        })
      } catch (error) {
        console.error('获取用户统计数据失败:', error)
        const detail = error.response?.data?.message || error.message
        this.$message.error(`获取统计数据失败：${detail || '请稍后重试'}`)
      } finally {
        this.loading = false
      }
    },

    handleDaysChange() {
      this.fetchStatistics()
    },

    // ---------- 图表渲染 ----------
    renderAllCharts() {
      this.renderRoleChart()
      this.renderGenderChart()
      this.renderGradeChart()
      this.renderClassChart()
      this.renderTrendChart()
      this.renderEngagementChart()
      this.renderCompletenessChart()
    },

    // 角色分布：玫瑰图
    renderRoleChart() {
      if (!this.$refs.roleChart || !this.hasData(this.roleDistribution)) return
      const chart = getChartInstance(this.$refs.roleChart, this.charts.role)
      this.charts.role = chart
      chart.setOption({
        tooltip: { trigger: 'item', formatter: '{b}: {c} 人 ({d}%)' },
        legend: { orient: 'vertical', right: 10, top: 'middle', textStyle: { color: TEXT_COLOR } },
        color: PALETTE,
        series: [{
          name: '角色分布',
          type: 'pie',
          roseType: 'radius',
          radius: ['25%', '70%'],
          center: ['38%', '52%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
          label: { color: TEXT_COLOR, formatter: '{b}\n{c} 人' },
          data: this.roleDistribution.map(item => ({
            name: item.name,
            value: item.value
          }))
        }]
      }, true)
    },

    // 性别分布：环形图
    renderGenderChart() {
      if (!this.$refs.genderChart || !this.hasData(this.genderDistribution)) return
      const chart = getChartInstance(this.$refs.genderChart, this.charts.gender)
      this.charts.gender = chart
      chart.setOption({
        tooltip: { trigger: 'item', formatter: '{b}: {c} 人 ({d}%)' },
        legend: { bottom: 8, textStyle: { color: TEXT_COLOR } },
        color: ['#409EFF', '#F56C6C', '#C0C4CC'],
        series: [{
          name: '性别分布',
          type: 'pie',
          radius: ['45%', '68%'],
          center: ['50%', '45%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#fff', borderWidth: 2 },
          label: { color: TEXT_COLOR, formatter: '{b} {c}' },
          data: this.genderDistribution.map(item => ({
            name: item.name,
            value: item.value
          }))
        }]
      }, true)
    },

    // 年级分布：纵向柱状图
    renderGradeChart() {
      if (!this.$refs.gradeChart || !this.hasData(this.gradeDistribution)) return
      const chart = getChartInstance(this.$refs.gradeChart, this.charts.grade)
      this.charts.grade = chart
      chart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: '{b} 级: {c} 人' },
        grid: { left: 20, right: 20, bottom: 20, top: 30, containLabel: true },
        xAxis: {
          type: 'category',
          data: this.gradeDistribution.map(item => item.name),
          axisLabel: { color: TEXT_COLOR },
          axisLine: { lineStyle: { color: SPLIT_COLOR } }
        },
        yAxis: {
          type: 'value',
          name: '人数',
          nameTextStyle: { color: AXIS_COLOR },
          axisLabel: { color: TEXT_COLOR },
          splitLine: { lineStyle: { color: SPLIT_COLOR } }
        },
        series: [{
          name: '人数',
          type: 'bar',
          barWidth: '45%',
          itemStyle: { color: '#409EFF', borderRadius: [4, 4, 0, 0] },
          label: { show: true, position: 'top', color: TEXT_COLOR },
          data: this.gradeDistribution.map(item => item.value)
        }]
      }, true)
    },

    // 班级人数 Top10：横向条形图（反转数组使最大值在最上方）
    renderClassChart() {
      if (!this.$refs.classChart || !this.hasData(this.classDistribution)) return
      const items = this.classDistribution.slice().reverse()
      const chart = getChartInstance(this.$refs.classChart, this.charts.klass)
      this.charts.klass = chart
      chart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: '{b}: {c} 人' },
        grid: { left: 20, right: 40, bottom: 10, top: 20, containLabel: true },
        xAxis: {
          type: 'value',
          name: '人数',
          nameTextStyle: { color: AXIS_COLOR },
          axisLabel: { color: TEXT_COLOR },
          splitLine: { lineStyle: { color: SPLIT_COLOR } }
        },
        yAxis: {
          type: 'category',
          data: items.map(item => item.name),
          axisLabel: { color: TEXT_COLOR },
          axisLine: { lineStyle: { color: SPLIT_COLOR } }
        },
        series: [{
          name: '人数',
          type: 'bar',
          barWidth: '55%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#67C23A' },
              { offset: 1, color: '#95D475' }
            ]),
            borderRadius: [0, 4, 4, 0]
          },
          label: { show: true, position: 'right', color: TEXT_COLOR },
          data: items.map(item => item.value)
        }]
      }, true)
    },

    // 活跃趋势：堆叠面积图
    renderTrendChart() {
      if (!this.$refs.trendChart || !this.activityTrend.length) return
      const labels = this.activityTrend.map(item => item.label)
      const chart = getChartInstance(this.$refs.trendChart, this.charts.trend)
      this.charts.trend = chart
      chart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
        legend: { top: 0, textStyle: { color: TEXT_COLOR } },
        grid: { left: 20, right: 30, bottom: 20, top: 40, containLabel: true },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: labels,
          axisLabel: { color: TEXT_COLOR },
          axisLine: { lineStyle: { color: SPLIT_COLOR } }
        },
        yAxis: {
          type: 'value',
          name: '人次',
          nameTextStyle: { color: AXIS_COLOR },
          axisLabel: { color: TEXT_COLOR },
          splitLine: { lineStyle: { color: SPLIT_COLOR } }
        },
        series: [
          {
            name: '试卷作答',
            type: 'line',
            smooth: true,
            stack: 'total',
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(64, 158, 255, 0.75)' },
                { offset: 1, color: 'rgba(64, 158, 255, 0.08)' }
              ])
            },
            itemStyle: { color: '#409EFF' },
            lineStyle: { width: 2 },
            emphasis: { focus: 'series' },
            data: this.activityTrend.map(item => item.exam_count)
          },
          {
            name: '快速测评',
            type: 'line',
            smooth: true,
            stack: 'total',
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(103, 194, 58, 0.75)' },
                { offset: 1, color: 'rgba(103, 194, 58, 0.08)' }
              ])
            },
            itemStyle: { color: '#67C23A' },
            lineStyle: { width: 2 },
            emphasis: { focus: 'series' },
            data: this.activityTrend.map(item => item.quick_count)
          }
        ]
      }, true)
    },

    // 参与度分布：柱状图
    renderEngagementChart() {
      if (!this.$refs.engagementChart || !this.hasData(this.engagementDistribution)) return
      const chart = getChartInstance(this.$refs.engagementChart, this.charts.engagement)
      this.charts.engagement = chart
      chart.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: '{b}: {c} 人' },
        grid: { left: 20, right: 20, bottom: 20, top: 30, containLabel: true },
        xAxis: {
          type: 'category',
          data: this.engagementDistribution.map(item => item.name),
          axisLabel: { color: TEXT_COLOR, interval: 0, rotate: 25 },
          axisLine: { lineStyle: { color: SPLIT_COLOR } }
        },
        yAxis: {
          type: 'value',
          name: '人数',
          nameTextStyle: { color: AXIS_COLOR },
          axisLabel: { color: TEXT_COLOR },
          splitLine: { lineStyle: { color: SPLIT_COLOR } }
        },
        series: [{
          name: '人数',
          type: 'bar',
          barWidth: '50%',
          itemStyle: { color: '#E6A23C', borderRadius: [4, 4, 0, 0] },
          label: { show: true, position: 'top', color: TEXT_COLOR },
          data: this.engagementDistribution.map(item => item.value)
        }]
      }, true)
    },

    // 资料完善度：横向百分比条
    renderCompletenessChart() {
      if (!this.$refs.completenessChart || !this.hasData(this.completeness)) return
      const items = this.completeness.slice().reverse()
      const chart = getChartInstance(this.$refs.completenessChart, this.charts.completeness)
      this.charts.completeness = chart
      chart.setOption({
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: function (params) {
            const p = params && params[0]
            if (!p) return ''
            const item = items[p.dataIndex]
            return `${item.label}<br/>已填写 ${item.count} 人 (${item.rate}%)<br/>缺失 ${item.missing} 人`
          }
        },
        grid: { left: 20, right: 60, bottom: 10, top: 20, containLabel: true },
        xAxis: {
          type: 'value',
          max: 100,
          axisLabel: { formatter: '{value}%', color: TEXT_COLOR },
          splitLine: { lineStyle: { color: SPLIT_COLOR } }
        },
        yAxis: {
          type: 'category',
          data: items.map(item => item.label),
          axisLabel: { color: TEXT_COLOR },
          axisLine: { lineStyle: { color: SPLIT_COLOR } }
        },
        series: [{
          name: '填写率',
          type: 'bar',
          barWidth: '55%',
          itemStyle: { color: '#8B5CF6', borderRadius: [0, 4, 4, 0] },
          label: { show: true, position: 'right', formatter: '{c}%', color: TEXT_COLOR },
          data: items.map(item => item.rate)
        }]
      }, true)
    },

    // ---------- 工具方法 ----------
    hasData(list) {
      return Array.isArray(list) && list.length > 0
    },

    formatCardValue(value) {
      if (value === null || value === undefined) return '—'
      return value
    },

    getCardSub(card) {
      if (card.key === 'recent_active' && card.sub !== undefined && card.sub !== null) {
        return `活跃率 ${card.sub}%`
      }
      if (card.key === 'avg_score' && card.sub_label) {
        return card.sub_label
      }
      return ''
    },

    normalizePercent(value) {
      const num = Number(value)
      if (isNaN(num)) return 0
      if (num < 0) return 0
      if (num > 100) return 100
      return Math.round(num * 10) / 10
    },

    scoreColor(score) {
      const num = Number(score)
      if (isNaN(num)) return '#909399'
      if (num >= 85) return '#67C23A'
      if (num >= 70) return '#409EFF'
      if (num >= 60) return '#E6A23C'
      return '#F56C6C'
    },

    joinRateColor(rate) {
      const num = Number(rate)
      if (num >= 80) return '#67C23A'
      if (num >= 50) return '#409EFF'
      if (num > 0) return '#E6A23C'
      return '#C0C4CC'
    },

    contributionPercent(total) {
      const max = this.teacherContribution.reduce((acc, item) => Math.max(acc, item.total), 0)
      if (!max) return 0
      return Math.round((total / max) * 100)
    },

    // ---------- 图表生命周期 ----------
    handleResize() {
      if (this.resizeTimer) clearTimeout(this.resizeTimer)
      this.resizeTimer = setTimeout(() => {
        Object.keys(this.charts).forEach(key => {
          const chart = this.charts[key]
          if (chart && typeof chart.resize === 'function' && !chart.isDisposed()) {
            chart.resize()
          }
        })
      }, 150)
    },

    disposeCharts() {
      Object.keys(this.charts).forEach(key => {
        const chart = this.charts[key]
        if (chart && typeof chart.isDisposed === 'function' && !chart.isDisposed()) {
          chart.dispose()
        }
        this.charts[key] = null
      })
    }
  }
}
</script>

<style scoped>
.user-statistics-container {
  padding: 20px;
  background: #f5f7fa;
  min-height: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
  flex-wrap: wrap;
  gap: 12px;
}

.page-title-wrap {
  display: flex;
  flex-direction: column;
}

.page-title {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: #303133;
}

.page-subtitle {
  margin-top: 4px;
  font-size: 13px;
  color: #909399;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.generated-tip {
  margin-bottom: 14px;
  font-size: 13px;
  color: #909399;
}

/* ---------- 指标卡 ---------- */
.cards-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.stat-card {
  display: flex;
  align-items: center;
  padding: 16px 18px;
  background: #fff;
  border-radius: 8px;
  border-left: 4px solid #409EFF;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.stat-icon {
  width: 46px;
  height: 46px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 14px;
  flex-shrink: 0;
}

.stat-icon i {
  font-size: 22px;
  color: #fff;
}

.stat-body {
  min-width: 0;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #303133;
  line-height: 1.2;
}

.stat-unit {
  font-size: 13px;
  font-weight: 400;
  color: #909399;
  margin-left: 3px;
}

.stat-label {
  margin-top: 4px;
  font-size: 13px;
  color: #606266;
}

.stat-sub {
  margin-top: 2px;
  font-size: 12px;
  color: #909399;
}

/* ---------- 图表网格 ---------- */
.charts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.chart-card {
  position: relative;
}

.chart-card.span-2 {
  grid-column: 1 / -1;
}

.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.chart-empty {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #c0c4cc;
  font-size: 14px;
}

/* ---------- 表格 ---------- */
.table-card {
  margin-bottom: 18px;
}

.table-empty {
  padding: 30px 0;
  text-align: center;
  color: #c0c4cc;
  font-size: 13px;
}

.muted-text {
  color: #c0c4cc;
}

.gender-male {
  color: #409EFF;
}

.gender-female {
  color: #F56C6C;
}

.gender-split {
  margin: 0 6px;
  color: #dcdfe6;
}

@media (max-width: 900px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}
</style>
