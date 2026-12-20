<template>
  <div class="quick-assessment-container">
    <!-- 头部操作区域 -->
    <div class="header-container">
      <div class="header-left">
        <h2 class="page-title">快速测评管理</h2>
        <p class="page-description">管理已发布的快速测评，支持查看统计、结束测评、删除等操作</p>
      </div>
      
      <div class="header-right">
        <el-button 
          type="primary" 
          icon="el-icon-back" 
          @click="handleBack"
          class="back-btn"
        >
          返回题目管理
        </el-button>
        
        <el-button 
          type="success" 
          icon="el-icon-refresh" 
          @click="fetchAssessments"
          :loading="loading"
        >
          刷新
        </el-button>
      </div>
    </div>
    
    <!-- 快速测评功能说明 -->
    <el-alert
      title="功能说明"
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 20px;"
    >
      <div>
        <p>1. 快速测评是老师在课堂上临时发布的一道题，学生通过接入码或扫码加入答题</p>
        <p>2. 测评状态：<el-tag size="mini" type="success">进行中</el-tag>表示学生可继续加入，
           <el-tag size="mini" type="info">已结束</el-tag>表示已停止接收新提交</p>
        <p>3. 点击"查看统计"可查看实时答题情况和结果分析</p>
      </div>
    </el-alert>
    
    <!-- 搜索和筛选区域 -->
    <div class="search-container">
      <el-card shadow="never" class="search-card">
        <div class="search-form">
          <el-row :gutter="20">
            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <div class="search-item">
                <label class="search-label">关键词搜索</label>
                <el-input
                  v-model="searchForm.keyword"
                  placeholder="请输入测评标题、接入码"
                  clearable
                  @clear="handleSearch"
                  @keyup.enter.native="handleSearch"
                  prefix-icon="el-icon-search"
                />
              </div>
            </el-col>
            
            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <div class="search-item">
                <label class="search-label">状态筛选</label>
                <el-select
                  v-model="searchForm.status"
                  placeholder="全部状态"
                  clearable
                  @change="handleSearch"
                  style="width: 100%"
                >
                  <el-option label="进行中" value="active" />
                  <el-option label="已结束" value="ended" />
                </el-select>
              </div>
            </el-col>
            
            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <div class="search-item">
                <label class="search-label">题目类型</label>
                <el-select
                  v-model="searchForm.template_type"
                  placeholder="全部类型"
                  clearable
                  @change="handleSearch"
                  style="width: 100%"
                >
                  <el-option label="常规填空题" :value="1" />
                  <el-option label="随机参数填空题" :value="2" />
                </el-select>
              </div>
            </el-col>
            
            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <div class="search-item">
                <label class="search-label">&nbsp;</label>
                <div class="search-buttons">
                  <el-button type="primary" @click="handleSearch" :loading="loading">
                    搜索
                  </el-button>
                  <el-button @click="handleReset">
                    重置
                  </el-button>
                </div>
              </div>
            </el-col>
          </el-row>
        </div>
      </el-card>
    </div>
    
    <!-- 统计信息 -->
    <div class="statistics-container" v-if="totalCount > 0">
      <el-row :gutter="20">
        <el-col :xs="12" :sm="6" v-for="(item, index) in statCards" :key="index">
          <el-card shadow="hover" class="stat-card" :class="`stat-card-${index}`">
            <div class="stat-content">
              <div class="stat-icon">
                <i :class="item.icon" :style="{color: item.color}"></i>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ item.value }}</div>
                <div class="stat-label">{{ item.label }}</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
    
    <!-- 数据表格区域 -->
    <div class="table-container">
      <el-card shadow="never" class="table-card">
        <div class="table-header">
          <div class="table-title">
            测评列表
            <el-tag v-if="pagination.total > 0" type="info" size="small">
              共 {{ pagination.total }} 条记录
            </el-tag>
          </div>
          
          <div class="table-actions">
            <el-button
              size="small"
              icon="el-icon-download"
              @click="exportData"
              :loading="listExporting"
              :disabled="tableData.length === 0"
            >
              导出列表(Excel)
            </el-button>
          </div>
        </div>
        
        <el-table
          v-loading="loading"
          :data="tableData"
          :header-cell-style="{background: '#f5f7fa', color: '#606266'}"
          stripe
          style="width: 100%"
          class="assessment-table"
        >
          <el-table-column
            prop="id"
            label="ID"
            width="80"
            align="center"
            sortable
          >
            <template slot-scope="scope">
              <span class="id-column">{{ scope.row.id }}</span>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="title"
            label="测评标题"
            min-width="180"
          >
            <template slot-scope="scope">
              <div class="title-cell">
                <div class="title-text" :title="scope.row.title">
                  {{ scope.row.title || '未命名测评' }}
                </div>
                <div class="subtitle">
                  <el-tag size="mini" :type="scope.row.template_type === 1 ? 'info' : 'warning'">
                    {{ scope.row.template_type_display }}
                  </el-tag>
                  <span v-if="scope.row.template_title" class="template-title">
                    题目: {{ scope.row.template_title }}
                  </span>
                </div>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="access_code"
            label="接入码"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <div class="access-code-cell">
                <span class="access-code-value">{{ scope.row.access_code }}</span>
                <el-tooltip content="复制接入码" placement="top">
                  <el-button
                    type="text"
                    icon="el-icon-copy-document"
                    @click="copyAccessCode(scope.row.access_code)"
                    size="mini"
                    class="copy-btn"
                  />
                </el-tooltip>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="status"
            label="状态"
            width="100"
            align="center"
          >
            <template slot-scope="scope">
              <el-tag
                :type="scope.row.status === 'active' ? 'success' : 'info'"
                size="small"
                effect="dark"
              >
                {{ scope.row.status_display }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="teacher_name"
            label="发布老师"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <div v-if="scope.row.teacher_name" class="teacher-info">
                <el-avatar
                  :size="24"
                  :src="getTeacherAvatar(scope.row)"
                  class="teacher-avatar"
                >
                  {{ scope.row.teacher_name.charAt(0) }}
                </el-avatar>
                <span class="teacher-name">{{ scope.row.teacher_name }}</span>
              </div>
              <span v-else class="empty-text">未知</span>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="created_at"
            label="创建时间"
            width="160"
            align="center"
            sortable
          >
            <template slot-scope="scope">
              <div class="time-cell">
                <div>{{ formatDate(scope.row.created_at, 'date') }}</div>
                <div class="time-sub">{{ formatDate(scope.row.created_at, 'time') }}</div>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column
            label="参与情况"
            width="140"
            align="center"
          >
            <template slot-scope="scope">
              <div class="participation-info">
                <div class="participation-item">
                  <i class="el-icon-user"></i>
                  <span class="participation-value">{{ scope.row.participant_count || 0 }}</span>
                  <span class="participation-label">人加入</span>
                </div>
                <div class="participation-item">
                  <i class="el-icon-edit"></i>
                  <span class="participation-value">{{ scope.row.submitted_count || 0 }}</span>
                  <span class="participation-label">人提交</span>
                </div>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="average_score"
            label="平均分"
            width="100"
            align="center"
            sortable
          >
            <template slot-scope="scope">
              <div v-if="scope.row.average_score !== null && scope.row.average_score !== undefined">
                <el-tag
                  :type="getScoreTagType(scope.row.average_score)"
                  size="small"
                >
                  {{ scope.row.average_score.toFixed(1) }}
                </el-tag>
              </div>
              <span v-else class="empty-text">暂无</span>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="ended_at"
            label="结束时间"
            width="160"
            align="center"
            sortable
          >
            <template slot-scope="scope">
              <div v-if="scope.row.ended_at" class="time-cell">
                <div>{{ formatDate(scope.row.ended_at, 'date') }}</div>
                <div class="time-sub">{{ formatDate(scope.row.ended_at, 'time') }}</div>
              </div>
              <span v-else class="empty-text">进行中</span>
            </template>
          </el-table-column>
          
          <el-table-column
            label="操作"
            width="400"
            align="center"
            fixed="right"
          >
            <template slot-scope="scope">
              <div class="action-buttons">
                <!-- 导出成绩按钮 -->
                <el-button
                  type="text"
                  size="small"
                  style="color: #409EFF;"
                  icon="el-icon-download"
                  @click="handleExportScores(scope.row)"
                >
                  导出成绩
                </el-button>

                <!-- 查看统计按钮 -->
                <el-button
                  type="text"
                  size="small"
                  style="color: #409EFF;"
                  icon="el-icon-data-analysis"
                  @click="handleViewStats(scope.row)"
                  :loading="scope.row.viewStatsLoading"
                >
                  查看实时统计
                </el-button>
                
                <!-- 结束/重新开始按钮 -->
                <el-button
                  v-if="scope.row.status === 'active'"
                  type="text"
                  size="small"
                  style="color: #E6A23C;"
                  icon="el-icon-switch-button"
                  @click="handleEndAssessment(scope.row)"
                  :loading="scope.row.endLoading"
                >
                  结束
                </el-button>
                
                <el-button
                  v-else
                  type="text"
                  size="small"
                  style="color: #67C23A;"
                  icon="el-icon-video-play"
                  @click="handleRestartAssessment(scope.row)"
                  :loading="scope.row.restartLoading"
                >
                  重新开始
                </el-button>
                
                <!-- 查看二维码按钮 -->
                <el-button
                  type="text"
                  size="small"
                  icon="el-icon-camera"
                  @click="handleViewQRCode(scope.row)"
                >
                  二维码
                </el-button>
                
                <!-- 删除按钮 -->
                <el-popconfirm
                  title="确定要删除这个测评吗？此操作不可恢复。"
                  @confirm="handleDelete(scope.row.id)"
                  confirm-button-text="确定"
                  cancel-button-text="取消"
                >
                  <el-button
                    slot="reference"
                    type="text"
                    size="small"
                    icon="el-icon-delete"
                    style="color: #f56c6c;"
                    :disabled="scope.row.teacher_name !== $store.state.User.username"
                  >
                    删除
                  </el-button>
                </el-popconfirm>
              </div>
            </template>
          </el-table-column>
        </el-table>
        
        <!-- 分页组件 -->
        <div class="pagination-container" v-if="pagination.total > 0">
          <el-pagination
            background
            layout="total, sizes, prev, pager, next, jumper"
            :current-page="pagination.page"
            :page-sizes="[10, 20, 50, 100]"
            :page-size="pagination.pageSize"
            :total="pagination.total"
            @size-change="handleSizeChange"
            @current-change="handlePageChange"
          />
        </div>
      </el-card>
    </div>
    
    <!-- 统计详情对话框 -->
    <el-dialog
      :title="`测评实时统计 - ${currentAssessment?.title || ''}`"
      :visible.sync="statsDialogVisible"
      width="900px"
      :close-on-click-modal="false"
      class="stats-dialog"
      @close="handleStatsDialogClose"
    >
      <div v-loading="statsLoading">
        <!-- 控制栏 -->
        <div class="stats-controls">
          <el-space>
            <el-switch
              v-model="statsAutoRefresh"
              active-text="自动刷新"
              inactive-text="手动刷新"
              @change="toggleAutoRefresh"
              style="margin-right: 20px;"
            />
            <el-tag
              v-if="currentAssessment?.status === 'active'"
              type="success"
              effect="dark"
            >
              进行中
            </el-tag>
            <el-tag
              v-else-if="currentAssessment?.status === 'ended'"
              type="info"
              effect="dark"
            >
              已结束
            </el-tag>
            <span v-if="pollingEnabled" class="polling-indicator">
              <i class="el-icon-loading" style="margin-right: 4px;"></i>
              实时更新中...
            </span>
          </el-space>
        </div>
        <div class="assessment-info">
          <h4>{{ currentAssessment?.title }}</h4>
          <p>接入码：&nbsp; 
            <strong style="font-size: xx-large; color: #409EFF;">{{ access_code }}</strong>
          </p>
        </div>
        
        <div class="qrcode-display">
          <div v-if="qrCodeImageUrl" class="qrcode-image-container">
            <img :src="qrCodeImageUrl" alt="测评二维码" class="qrcode-image" style="width: 240px; height: 240px;" />
          </div>
          <div v-else class="qrcode-loading">
            <i class="el-icon-loading"></i>
            <p>生成二维码中...</p>
          </div>
        </div>
        <div v-if="currentAssessmentStats">
          <!-- 统计概览 -->
          <div class="stats-overview">
            <el-row :gutter="20">
              <el-col :span="6">
                <el-card shadow="hover" class="stat-card-small">
                  <div class="stat-content">
                    <div class="stat-icon">
                      <i class="el-icon-user" style="color: #409EFF;"></i>
                    </div>
                    <div class="stat-info">
                      <div class="stat-value">{{ currentAssessmentStats.total_participants || 0 }}</div>
                      <div class="stat-label">参与人数</div>
                    </div>
                  </div>
                </el-card>
              </el-col>
              
              <el-col :span="6">
                <el-card shadow="hover" class="stat-card-small">
                  <div class="stat-content">
                    <div class="stat-icon">
                      <i class="el-icon-check" style="color: #67C23A;"></i>
                    </div>
                    <div class="stat-info">
                      <div class="stat-value">{{ currentAssessmentStats.submitted_participants || 0 }}</div>
                      <div class="stat-label">已提交</div>
                    </div>
                  </div>
                </el-card>
              </el-col>
              
              <el-col :span="6">
                <el-card shadow="hover" class="stat-card-small">
                  <div class="stat-content">
                    <div class="stat-icon">
                      <i class="el-icon-s-data" style="color: #E6A23C;"></i>
                    </div>
                    <div class="stat-info">
                      <div class="stat-value">{{ currentAssessmentStats.average_score?.toFixed(1) || '0.0' }}</div>
                      <div class="stat-label">平均分</div>
                    </div>
                  </div>
                </el-card>
              </el-col>
              
              <el-col :span="6">
                <el-card shadow="hover" class="stat-card-small">
                  <div class="stat-content">
                    <div class="stat-icon">
                      <i class="el-icon-success" style="color: #F56C6C;"></i>
                    </div>
                    <div class="stat-info">
                      <div class="stat-value">{{ currentAssessmentStats.pass_rate?.toFixed(1) || '0.0' }}%</div>
                      <div class="stat-label">及格率</div>
                    </div>
                  </div>
                </el-card>
              </el-col>
            </el-row>
          </div>
          
          <!-- 学生列表 -->
          <div class="participants-section">
            <h3 class="section-title">学生答题情况 ({{ currentAssessmentStats.submitted_participants || 0 }}/{{ currentAssessmentStats.total_participants || 0 }} 已提交)</h3>
            <el-table
              :data="currentAssessmentStats.participants || []"
              border
              size="small"
              style="width: 100%;"
              max-height="300"
            >
              <el-table-column prop="student_name" label="学生姓名" width="120" align="center" fixed />
              <el-table-column prop="student_class" label="班级" width="100" align="center" />
              <el-table-column label="状态" width="100" align="center">
                <template slot-scope="scope">
                  <el-tag
                    :type="scope.row.status === 'submitted' ? 'success' : 'info'"
                    size="small"
                  >
                    {{ scope.row.status_display }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="score" label="得分" width="100" align="center">
                <template slot-scope="scope">
                  <span v-if="scope.row.score !== undefined && scope.row.score !== null">
                    <el-tag :type="getScoreTagType(scope.row.score)" size="small">
                      {{ scope.row.score.toFixed(1) }}
                    </el-tag>
                  </span>
                  <span v-else class="empty-text">未提交</span>
                </template>
              </el-table-column>
              <el-table-column prop="is_correct" label="是否正确" width="100" align="center">
                <template slot-scope="scope">
                  <span v-if="scope.row.is_correct === true">
                    <i class="el-icon-success" style="color: #67C23A;"></i>
                  </span>
                  <span v-else-if="scope.row.is_correct === false">
                    <i class="el-icon-error" style="color: #F56C6C;"></i>
                  </span>
                  <span v-else class="empty-text">-</span>
                </template>
              </el-table-column>
              <el-table-column prop="submitted_at" label="提交时间" width="160" align="center">
                <template slot-scope="scope">
                  <span v-if="scope.row.submitted_at">
                    {{ formatDate(scope.row.submitted_at, 'short') }}
                  </span>
                  <span v-else class="empty-text">-</span>
                </template>
              </el-table-column>
              <!-- 添加操作列 -->
              <el-table-column label="操作" width="100" align="center" fixed="right">
                <template slot-scope="scope">
                  <el-button
                    v-if="scope.row.status === 'submitted' && isCurrentAssessmentEnded"
                    type="text"
                    size="small"
                    @click="handleViewStudentDetail(scope.row)"
                    :disabled="scope.row.score === undefined"
                  >
                    详情
                  </el-button>
                  <span v-else class="empty-text">-</span>
                </template>
              </el-table-column>
            </el-table>
          </div>
          
          <!-- 分数分布 -->
          <div class="score-distribution-section" v-if="currentAssessmentStats.score_distribution && currentAssessmentStats.score_distribution.length > 0">
            <h3 class="section-title">分数分布</h3>
            <div class="distribution-chart">
              <div
                v-for="(item, index) in currentAssessmentStats.score_distribution"
                :key="index"
                class="distribution-item"
              >
                <div class="distribution-range">{{ item.range }}</div>
                <div class="distribution-bar-container">
                  <div
                    class="distribution-bar"
                    :style="{width: getDistributionWidth(item.count) + '%'}"
                    :class="`distribution-bar-${index % 5}`"
                  >
                    <span class="distribution-count">{{ item.count }}人</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 答题趋势（模拟） -->
          <div class="submission-trend-section">
            <h3 class="section-title">近一小时提交时间分布</h3>
            <div class="trend-chart">
              <div
                v-for="(item, index) in currentAssessmentStats.submission_over_time || []"
                :key="index"
                class="trend-item"
              >
                <div class="trend-time">{{ item.time }}</div>
                <div class="trend-bar-container">
                  <div
                    class="trend-bar"
                    :style="{height: (item.count / maxSubmissionCount) * 100 + '%'}"
                  >
                    <span class="trend-count">{{ item.count }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div v-else class="empty-stats">
          <el-empty description="统计信息加载失败"></el-empty>
        </div>
      </div>
      
      <span slot="footer" class="dialog-footer">
        <el-button @click="handleStatsDialogClose">关闭</el-button>
        <el-button
          type="success"
          icon="el-icon-download"
          @click="handleExportScores(currentAssessment)"
          :loading="exporting"
        >
          导出成绩
        </el-button>
        <el-button
          v-if="isCurrentAssessmentEnded"
          type="warning"
          @click="handleViewDetailedStats"
          :loading="detailedStatsLoading"
        >
          查看详细统计
        </el-button>
        <el-button
          type="primary"
          @click="refreshStats"
          :loading="statsLoading"
        >
          刷新数据
        </el-button>
      </span>
    </el-dialog>
    
    <!-- 二维码对话框 -->
    <el-dialog
      title="测评二维码"
      :visible.sync="qrcodeDialogVisible"
      width="500px"
      class="qrcode-dialog"
    >
      <div v-if="currentQRAssessment" class="qrcode-content">
        <div class="assessment-info">
          <h4>{{ currentQRAssessment.title }}</h4>
          <p>接入码：&nbsp; 
            <strong style="font-size: xx-large; color: #409EFF;">{{ currentQRAssessment.access_code }}</strong>
          </p>
          <p>状态: 
            <el-tag :type="currentQRAssessment.status === 'active' ? 'success' : 'info'" size="small">
              {{ currentQRAssessment.status_display }}
            </el-tag>
          </p>
        </div>
        
        <div class="qrcode-display">
          <div v-if="qrCodeImageUrl" class="qrcode-image-container">
            <img :src="qrCodeImageUrl" alt="测评二维码" class="qrcode-image" />
          </div>
          <div v-else class="qrcode-loading">
            <i class="el-icon-loading"></i>
            <p>生成二维码中...</p>
          </div>
        </div>
        
        <div class="join-url">
          <p>加入链接:</p>
          <el-input
            v-model="currentQRAssessment.join_url"
            readonly
            size="small"
            class="join-url-input"
          >
            <el-button
              slot="append"
              icon="el-icon-copy-document"
              @click="copyJoinUrl"
            />
          </el-input>
        </div>
      </div>
      
      <span slot="footer" class="dialog-footer">
        <el-button @click="qrcodeDialogVisible = false">关闭</el-button>
        <el-button
          type="primary"
          @click="downloadQRCode"
          :disabled="!qrCodeImageUrl"
        >
          下载二维码
        </el-button>
      </span>
    </el-dialog>

    <!-- 详细统计对话框 -->
    <el-dialog
      :title="`测评详细统计 - ${currentAssessment?.title || ''}`"
      :visible.sync="detailedStatsDialogVisible"
      width="1000px"
      :close-on-click-modal="false"
      class="detailed-stats-dialog"
      @close="handleDetailedStatsDialogClose"
    >
      <div v-loading="detailedStatsLoading">
        <div v-if="currentDetailedStats">
          <!-- 标签页导航 -->
          <el-tabs v-model="detailedStatsActiveTab" type="border-card">
            <!-- 总体概览 -->
            <el-tab-pane label="总体概览" name="overview">
              <div class="tab-content">
                <!-- 总体统计卡片 -->
                <div class="overall-stats-section">
                  <h3 class="section-title">总体统计</h3>
                  <el-row :gutter="20">
                    <el-col :span="6">
                      <el-card shadow="hover" class="stat-card-small">
                        <div class="stat-content">
                          <div class="stat-icon">
                            <i class="el-icon-user" style="color: #409EFF;"></i>
                          </div>
                          <div class="stat-info">
                            <div class="stat-value">{{ currentDetailedStats.overall_stats?.total_participants || 0 }}</div>
                            <div class="stat-label">参与人数</div>
                          </div>
                        </div>
                      </el-card>
                    </el-col>
                    
                    <el-col :span="6">
                      <el-card shadow="hover" class="stat-card-small">
                        <div class="stat-content">
                          <div class="stat-icon">
                            <i class="el-icon-check" style="color: #67C23A;"></i>
                          </div>
                          <div class="stat-info">
                            <div class="stat-value">{{ currentDetailedStats.overall_stats?.submitted_participants || 0 }}</div>
                            <div class="stat-label">已提交</div>
                          </div>
                        </div>
                      </el-card>
                    </el-col>
                    
                    <el-col :span="6">
                      <el-card shadow="hover" class="stat-card-small">
                        <div class="stat-content">
                          <div class="stat-icon">
                            <i class="el-icon-s-data" style="color: #E6A23C;"></i>
                          </div>
                          <div class="stat-info">
                            <div class="stat-value">{{ currentDetailedStats.overall_stats?.average_score?.toFixed(1) || '0.0' }}</div>
                            <div class="stat-label">平均分</div>
                          </div>
                        </div>
                      </el-card>
                    </el-col>
                    
                    <el-col :span="6">
                      <el-card shadow="hover" class="stat-card-small">
                        <div class="stat-content">
                          <div class="stat-icon">
                            <i class="el-icon-success" style="color: #F56C6C;"></i>
                          </div>
                          <div class="stat-info">
                            <div class="stat-value">{{ currentDetailedStats.overall_stats?.pass_rate?.toFixed(1) || '0.0' }}%</div>
                            <div class="stat-label">及格率</div>
                          </div>
                        </div>
                      </el-card>
                    </el-col>
                  </el-row>
                  
                  <!-- 详细分数统计 -->
                  <div class="score-details">
                    <el-row :gutter="20">
                      <el-col :span="8">
                        <div class="score-detail-item">
                          <div class="detail-label">最高分</div>
                          <div class="detail-value">{{ currentDetailedStats.overall_stats?.highest_score || 0 }}</div>
                        </div>
                      </el-col>
                      <el-col :span="8">
                        <div class="score-detail-item">
                          <div class="detail-label">最低分</div>
                          <div class="detail-value">{{ currentDetailedStats.overall_stats?.lowest_score || 0 }}</div>
                        </div>
                      </el-col>
                      <el-col :span="8">
                        <div class="score-detail-item">
                          <div class="detail-label">提交率</div>
                          <div class="detail-value">{{ currentDetailedStats.overall_stats?.submission_rate?.toFixed(1) || '0.0' }}%</div>
                        </div>
                      </el-col>
                    </el-row>
                  </div>
                </div>
                
                <!-- 详细分数分布 -->
                <div class="detailed-distribution-section" v-if="currentDetailedStats.score_distribution_detailed">
                  <h3 class="section-title">详细分数分布</h3>
                  <el-table
                    :data="currentDetailedStats.score_distribution_detailed"
                    border
                    size="small"
                    style="width: 100%"
                  >
                    <el-table-column prop="range" label="分数段" width="100" align="center" />
                    <el-table-column prop="count" label="人数" width="100" align="center" />
                    <el-table-column prop="percentage" label="占比" width="100" align="center">
                      <template slot-scope="scope">
                        {{ scope.row.percentage }}%
                      </template>
                    </el-table-column>
                    <el-table-column label="柱状图" width="300">
                      <template slot-scope="scope">
                        <el-progress 
                          :percentage="scope.row.percentage" 
                          :stroke-width="20" 
                          :color="getScoreBarColor(scope.row.range)"
                          :show-text="false"
                        />
                      </template>
                    </el-table-column>
                  </el-table>
                </div>
                
                <!-- 时间统计 -->
                <div class="time-stats-section" v-if="currentDetailedStats.time_stats">
                  <h3 class="section-title">答题时间统计</h3>
                  <el-row :gutter="20">
                    <el-col :span="8">
                      <el-card shadow="hover" class="time-stat-card">
                        <div class="time-stat-content">
                          <div class="time-stat-icon">
                            <i class="el-icon-timer" style="color: #409EFF;"></i>
                          </div>
                          <div class="time-stat-info">
                            <div class="time-stat-value">{{ currentDetailedStats.time_stats.avg_submission_minutes?.toFixed(1) || 0 }}</div>
                            <div class="time-stat-label">平均用时(分钟)</div>
                          </div>
                        </div>
                      </el-card>
                    </el-col>
                    
                    <el-col :span="8">
                      <el-card shadow="hover" class="time-stat-card">
                        <div class="time-stat-content">
                          <div class="time-stat-icon">
                            <i class="el-icon-time" style="color: #67C23A;"></i>
                          </div>
                          <div class="time-stat-info">
                            <div class="time-stat-value">{{ currentDetailedStats.time_stats.min_submission_minutes?.toFixed(1) || 0 }}</div>
                            <div class="time-stat-label">最短用时(分钟)</div>
                          </div>
                        </div>
                      </el-card>
                    </el-col>
                    
                    <el-col :span="8">
                      <el-card shadow="hover" class="time-stat-card">
                        <div class="time-stat-content">
                          <div class="time-stat-icon">
                            <i class="el-icon-alarm-clock" style="color: #E6A23C;"></i>
                          </div>
                          <div class="time-stat-info">
                            <div class="time-stat-value">{{ currentDetailedStats.time_stats.max_submission_minutes?.toFixed(1) || 0 }}</div>
                            <div class="time-stat-label">最长用时(分钟)</div>
                          </div>
                        </div>
                      </el-card>
                    </el-col>
                  </el-row>
                </div>
              </div>
            </el-tab-pane>
            
            <!-- 各空统计 -->
            <el-tab-pane label="各空统计" name="blankStats" v-if="currentDetailedStats.blank_stats">
              <div class="tab-content">
                <h3 class="section-title">各空答题情况统计</h3>
                <el-table
                  :data="currentDetailedStats.blank_stats"
                  border
                  size="small"
                  style="width: 100%"
                >
                  <el-table-column prop="blank_index" label="填空序号" width="100" align="center" />
                  <el-table-column prop="total_attempts" label="作答人数" width="100" align="center" />
                  <el-table-column prop="correct_count" label="答对人数" width="100" align="center" />
                  <el-table-column prop="accuracy" label="正确率" width="100" align="center">
                    <template slot-scope="scope">
                      {{ scope.row.accuracy }}%
                    </template>
                  </el-table-column>
                  <el-table-column prop="difficulty_level" label="难度级别" width="100" align="center">
                    <template slot-scope="scope">
                      <el-tag
                        :type="getDifficultyLevelColor(scope.row.difficulty_level) === '#67C23A' ? 'success' : 
                              getDifficultyLevelColor(scope.row.difficulty_level) === '#E6A23C' ? 'warning' : 
                              getDifficultyLevelColor(scope.row.difficulty_level) === '#F56C6C' ? 'danger' : 'info'"
                        size="small"
                      >
                        {{ scope.row.difficulty_level }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="正确率进度" width="300">
                    <template slot-scope="scope">
                      <el-progress 
                        :percentage="scope.row.accuracy" 
                        :stroke-width="20" 
                        :color="getAccuracyColor(scope.row.accuracy)"
                        :show-text="false"
                      />
                    </template>
                  </el-table-column>
                </el-table>
                
                <!-- 正确率图表 -->
                <div class="accuracy-chart" v-if="currentDetailedStats.blank_stats.length > 0">
                  <h3 class="section-title">各空正确率对比</h3>
                  <div class="chart-container">
                    <div 
                      v-for="(item, index) in currentDetailedStats.blank_stats" 
                      :key="index"
                      class="chart-item"
                    >
                      <div class="chart-label">空{{ item.blank_index }}</div>
                      <div class="chart-bar-container">
                        <div
                          class="chart-bar"
                          :style="{height: item.accuracy + '%'}"
                          :class="`chart-bar-${index % 4}`"
                        >
                          <span class="chart-value">{{ item.accuracy.toFixed(1) }}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </el-tab-pane>
            
            <!-- 学生详情 -->
            <el-tab-pane label="学生详情" name="studentDetails" v-if="currentDetailedStats.student_details">
              <div class="tab-content">
                <h3 class="section-title">学生答题详情 (共{{ currentDetailedStats.student_details.length }}人)</h3>
                
                <!-- 搜索和筛选 -->
                <div class="student-search">
                  <el-input
                    v-model="studentSearchText"
                    placeholder="搜索学生姓名、学号或班级"
                    clearable
                    prefix-icon="el-icon-search"
                    style="width: 300px; margin-bottom: 20px;"
                  />
                </div>
                
                <el-table
                  :data="filteredStudentDetails"
                  border
                  size="small"
                  style="width: 100%"
                  max-height="500"
                >
                  <el-table-column prop="student_name" label="学生姓名" width="120" align="center" fixed />
                  <el-table-column prop="student_account" label="学号" width="120" align="center" />
                  <el-table-column prop="student_class" label="班级" width="100" align="center" />
                  <el-table-column label="状态" width="100" align="center">
                    <template slot-scope="scope">
                      <el-tag
                        :type="scope.row.status === 'submitted' ? 'success' : 'info'"
                        size="small"
                      >
                        {{ scope.row.status_display }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="score" label="得分" width="100" align="center" sortable>
                    <template slot-scope="scope">
                      <span v-if="scope.row.score !== undefined && scope.row.score !== null">
                        <el-tag :type="getScoreTagType(scope.row.score)" size="small">
                          {{ scope.row.score.toFixed(1) }}
                        </el-tag>
                      </span>
                      <span v-else class="empty-text">未提交</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="是否正确" width="100" align="center">
                    <template slot-scope="scope">
                      <span v-if="scope.row.is_correct === true">
                        <i class="el-icon-success" style="color: #67C23A;"></i>
                      </span>
                      <span v-else-if="scope.row.is_correct === false">
                        <i class="el-icon-error" style="color: #F56C6C;"></i>
                      </span>
                      <span v-else class="empty-text">-</span>
                    </template>
                  </el-table-column>
                  <el-table-column prop="time_used_minutes" label="用时(分钟)" width="120" align="center" sortable>
                    <template slot-scope="scope">
                      <span v-if="scope.row.time_used_minutes">
                        {{ scope.row.time_used_minutes.toFixed(1) }}
                      </span>
                      <span v-else class="empty-text">-</span>
                    </template>
                  </el-table-column>
                  <el-table-column prop="submitted_at" label="提交时间" width="160" align="center" sortable>
                    <template slot-scope="scope">
                      <span v-if="scope.row.submitted_at">
                        {{ formatDate(scope.row.submitted_at, 'short') }}
                      </span>
                      <span v-else class="empty-text">-</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="100" align="center" fixed="right">
                    <template slot-scope="scope">
                      <el-button
                        v-if="scope.row.status === 'submitted'"
                        type="text"
                        size="small"
                        @click="handleViewStudentDetail(scope.row)"
                      >
                        查看详情
                      </el-button>
                      <span v-else class="empty-text">-</span>
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>
        
        <div v-else class="empty-detailed-stats">
          <el-empty description="详细统计信息加载失败"></el-empty>
        </div>
      </div>
      
      <span slot="footer" class="dialog-footer">
        <el-button @click="handleDetailedStatsDialogClose">关闭</el-button>
        <el-button
          type="success"
          icon="el-icon-download"
          @click="handleExportScores(currentAssessment)"
          :loading="exporting"
        >
          导出成绩
        </el-button>
      </span>
    </el-dialog>

    <!-- 导出成绩对话框 -->
    <el-dialog
      title="导出成绩单"
      :visible.sync="exportDialogVisible"
      width="520px"
      :close-on-click-modal="false"
      class="export-dialog"
      append-to-body
    >
      <div v-loading="exportClassLoading">
        <el-alert
          type="info"
          :closable="false"
          show-icon
          style="margin-bottom: 18px;"
          title="测评进行中也可以导出，导出的为当前已提交学生的成绩"
        />

        <el-form label-width="100px" size="small">
          <el-form-item label="测评">
            <div class="export-assessment-title">
              {{ exportTarget?.title || '未命名测评' }}
              <el-tag size="mini" type="info" style="margin-left: 8px;">
                接入码 {{ exportTarget?.access_code }}
              </el-tag>
            </div>
          </el-form-item>

          <el-form-item label="班级筛选">
            <el-select
              v-model="exportForm.class_name"
              placeholder="全部班级"
              clearable
              filterable
              style="width: 100%;"
            >
              <el-option label="全部班级" value="" />
              <el-option
                v-for="item in exportClassOptions"
                :key="item.name"
                :label="`${item.name}（参与 ${item.total} 人 / 已提交 ${item.submitted} 人）`"
                :value="item.name"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="导出范围">
            <el-checkbox v-model="exportForm.include_unsubmitted">
              包含已加入但未提交的学生
            </el-checkbox>
          </el-form-item>
        </el-form>

        <div v-if="exportClassOptions.length === 0 && !exportClassLoading" class="export-empty-hint">
          暂无学生参与该测评，导出的成绩单将只包含测评信息。
        </div>
      </div>

      <span slot="footer" class="dialog-footer">
        <el-button @click="exportDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          icon="el-icon-download"
          :loading="exporting"
          @click="confirmExportScores"
        >
          确认导出
        </el-button>
      </span>
    </el-dialog>

    <!-- 学生详情对话框 -->
    <el-dialog
      :title="`学生答题详情 - ${currentStudentDetail?.student_name || ''}`"
      :visible.sync="studentDetailDialogVisible"
      width="800px"
      :close-on-click-modal="false"
      class="student-detail-dialog"
      @close="handleStudentDetailDialogClose"
    >
      <div v-loading="studentDetailLoading">
        <div v-if="currentStudentDetail">
          <!-- 学生基本信息 -->
          <div class="student-basic-info">
            <h3 class="section-title">学生信息</h3>
            <el-descriptions :column="2" border size="small">
              <el-descriptions-item label="学生姓名">{{ currentStudentDetail.student_name }}</el-descriptions-item>
              <el-descriptions-item label="班级">{{ currentStudentDetail.student_class }}</el-descriptions-item>
              <el-descriptions-item label="测评状态">{{ currentStudentDetail.status_display || currentStudentDetail.status }}</el-descriptions-item>
              <el-descriptions-item label="开始时间">{{ formatDate(currentStudentDetail.started_at) }}</el-descriptions-item>
              <el-descriptions-item label="提交时间">{{ formatDate(currentStudentDetail.submitted_at) }}</el-descriptions-item>
              <el-descriptions-item label="答题用时">
                {{ currentStudentDetail.answer_detail?.time_used_minutes ? 
                  currentStudentDetail.answer_detail.time_used_minutes.toFixed(1) + '分钟' : '-' }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
          
          <!-- 得分情况 -->
          <div class="score-info-section">
            <h3 class="section-title">得分情况</h3>
            <el-row :gutter="20">
              <el-col :span="6">
                <el-card shadow="hover" class="score-card">
                  <div class="score-content">
                    <div class="score-icon">
                      <i class="el-icon-s-data" style="color: #409EFF;"></i>
                    </div>
                    <div class="score-info">
                      <div class="score-value">{{ currentStudentDetail.score_detail?.score || 0 }}</div>
                      <div class="score-label">得分</div>
                    </div>
                  </div>
                </el-card>
              </el-col>
              
              <el-col :span="6">
                <el-card shadow="hover" class="score-card">
                  <div class="score-content">
                    <div class="score-icon">
                      <i class="el-icon-success" style="color: #67C23A;"></i>
                    </div>
                    <div class="score-info">
                      <div class="score-value">{{ currentStudentDetail.score_detail?.correct_blanks || 0 }}/{{ currentStudentDetail.score_detail?.total_blanks || 0 }}</div>
                      <div class="score-label">答对/总数</div>
                    </div>
                  </div>
                </el-card>
              </el-col>
              
              <el-col :span="6">
                <el-card shadow="hover" class="score-card">
                  <div class="score-content">
                    <div class="score-icon">
                      <i class="el-icon-trophy" style="color: #E6A23C;"></i>
                    </div>
                    <div class="score-info">
                      <div class="score-value">{{ currentStudentDetail.score_detail?.accuracy?.toFixed(1) || 0 }}%</div>
                      <div class="score-label">正确率</div>
                    </div>
                  </div>
                </el-card>
              </el-col>
              
              <el-col :span="6">
                <el-card shadow="hover" class="score-card">
                  <div class="score-content">
                    <div class="score-icon">
                      <i class="el-icon-check" 
                        :style="{color: currentStudentDetail.score_detail?.is_passed ? '#67C23A' : '#F56C6C'}"
                      ></i>
                    </div>
                    <div class="score-info">
                      <div class="score-value">
                        {{ currentStudentDetail.score_detail?.is_passed ? '通过' : '未通过' }}
                      </div>
                      <div class="score-label">通过状态</div>
                    </div>
                  </div>
                </el-card>
              </el-col>
            </el-row>
          </div>
          
          <!-- 题目详情 -->
          <div class="question-detail-section" v-if="currentStudentDetail.question_detail">
            <h3 class="section-title">题目详情</h3>
            <el-collapse v-model="activeQuestionCollapse">
              <el-collapse-item title="查看题目" name="question">
                <div class="question-content">
                  <div v-if="currentStudentDetail.question_detail.rendered_content" 
                      v-html="currentStudentDetail.question_detail.rendered_content"></div>
                  <div v-else>{{ currentStudentDetail.question_detail.original_content }}</div>
                  
                  <!-- 参数展示 -->
                  <div v-if="currentStudentDetail.question_detail.generated_parameters && 
                            Object.keys(currentStudentDetail.question_detail.generated_parameters).length > 0" 
                      class="parameters-section">
                    <h4>题目参数</h4>
                    <el-row :gutter="10">
                      <el-col 
                        v-for="(value, key) in currentStudentDetail.question_detail.generated_parameters" 
                        :key="key" 
                        :span="8"
                        style="margin-bottom: 10px;"
                      >
                        <el-tag type="info">{{ key }} = {{ value }}</el-tag>
                      </el-col>
                    </el-row>
                  </div>
                  
                  <!-- 知识点 -->
                  <div v-if="currentStudentDetail.question_detail.knowledge_points && 
                            currentStudentDetail.question_detail.knowledge_points.length > 0" 
                      class="knowledge-section">
                    <h4>知识点</h4>
                    <el-tag
                      v-for="(point, index) in currentStudentDetail.question_detail.knowledge_points"
                      :key="index"
                      size="small"
                      style="margin-right: 5px; margin-bottom: 5px;"
                    >
                      {{ point }}
                    </el-tag>
                  </div>
                </div>
              </el-collapse-item>
            </el-collapse>
          </div>
          
          <!-- 答案详情 -->
          <div class="answer-detail-section" v-if="currentStudentDetail.answer_detail?.blank_answers">
            <h3 class="section-title">答案详情</h3>
            <el-table
              :data="currentStudentDetail.answer_detail.blank_answers"
              border
              size="small"
              style="width: 100%"
            >
              <el-table-column prop="blank_index" label="填空序号" width="100" align="center" />
              <el-table-column prop="student_answer" label="学生答案" width="150" align="center" />
              <el-table-column prop="correct_answer" label="正确答案" width="150" align="center" />
              <el-table-column label="是否正确" width="100" align="center">
                <template slot-scope="scope">
                  <el-tag
                    :type="scope.row.is_correct ? 'success' : 'danger'"
                    size="small"
                  >
                    {{ scope.row.is_correct ? '正确' : '错误' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="对比" width="300">
                <template slot-scope="scope">
                  <div class="answer-comparison">
                    <span class="student-answer" :class="{'wrong-answer': !scope.row.is_correct}">
                      {{ scope.row.student_answer }}
                    </span>
                    <i class="el-icon-arrow-right" style="margin: 0 10px; color: #909399;"></i>
                    <span class="correct-answer">
                      {{ scope.row.correct_answer }}
                    </span>
                  </div>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
        
        <div v-else class="empty-student-detail">
          <el-empty description="学生详情信息加载失败"></el-empty>
        </div>
      </div>
      
      <span slot="footer" class="dialog-footer">
        <el-button @click="handleStudentDetailDialogClose">关闭</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import QRCode from 'qrcode'

export default {
  name: 'QuickAssessmentList',
  
  data() {
    return {
      // 加载状态
      loading: false,
      statsLoading: false,
      detailedStatsLoading: false,
      studentDetailLoading: false,
      
      // 表格数据
      tableData: [],
      
      // 分页信息
      pagination: {
        page: 1,
        pageSize: 20,
        total: 0
      },
      
      // 搜索表单
      searchForm: {
        keyword: '',
        status: null,
        template_type: null
      },
      
      // 统计信息
      totalCount: 0,
      activeCount: 0,
      endedCount: 0,
      
      // 详情对话框
      statsDialogVisible: false,
      currentAssessment: null,
      currentAssessmentStats: null,
      maxSubmissionCount: 0,
      
      // 详细统计对话框
      detailedStatsDialogVisible: false,
      currentDetailedStats: null,
      
      // 学生详情对话框
      studentDetailDialogVisible: false,
      currentStudentDetail: null,
      
      // 二维码对话框
      qrcodeDialogVisible: false,
      currentQRAssessment: null,
      qrCodeImageUrl: null,
      join_url: null,
      access_code: null,
      
      // 轮询相关
      pollingInterval: null,
      pollingEnabled: false,
      pollingIntervalTime: 8000, // 8秒轮询一次
      statsAutoRefresh: true, // 是否自动刷新统计
      
      // 详细统计的当前标签页
      detailedStatsActiveTab: 'overview',

      // 学生搜索
      studentSearchText: '',
      
      // 学生详情折叠面板
      activeQuestionCollapse: ['question'],

      // 导出成绩相关
      exportDialogVisible: false,
      exporting: false,
      listExporting: false,
      exportClassLoading: false,
      exportTarget: null,
      exportClassOptions: [],
      exportForm: {
        class_name: '',
        include_unsubmitted: false
      }
    };
  },
  
  computed: {
    // 统计卡片数据
    statCards() {
      return [
        {
          label: '测评总数',
          value: this.totalCount,
          icon: 'el-icon-document-copy',
          color: '#409EFF'
        },
        {
          label: '进行中',
          value: this.activeCount,
          icon: 'el-icon-video-play',
          color: '#67C23A'
        },
        {
          label: '已结束',
          value: this.endedCount,
          icon: 'el-icon-switch-button',
          color: '#909399'
        },
        {
          label: '参与总人数',
          value: this.getTotalParticipants(),
          icon: 'el-icon-user',
          color: '#E6A23A'
        }
      ];
    },
    
    // 当前测评是否已结束
    isCurrentAssessmentEnded() {
      return this.currentAssessment?.status === 'ended';
    },

    // 筛选学生详情
    filteredStudentDetails() {
      if (!this.currentDetailedStats || !this.currentDetailedStats.student_details) {
        return [];
      }
      
      if (!this.studentSearchText) {
        return this.currentDetailedStats.student_details;
      }
      
      const searchText = this.studentSearchText.toLowerCase();
      return this.currentDetailedStats.student_details.filter(student => {
        return (
          (student.student_name && student.student_name.toLowerCase().includes(searchText)) ||
          (student.student_account && student.student_account.toLowerCase().includes(searchText)) ||
          (student.student_class && student.student_class.toLowerCase().includes(searchText))
        );
      });
    }
  },
  
  mounted() {
    this.fetchAssessments();
  },
  
  beforeDestroy() {
    this.stopPolling();
  },
  
  methods: {
    // 获取用户ID
    getUserId() {
      if (this.$store && this.$store.state.user && this.$store.state.user.uid) {
        return this.$store.state.user.uid;
      }
      
      if (localStorage.getItem('user_id')) {
        return localStorage.getItem('user_id');
      }
      
      if (sessionStorage.getItem('user_id')) {
        return sessionStorage.getItem('user_id');
      }
      
      return null;
    },
    
    // 获取测评列表
    async fetchAssessments() {
      this.loading = true;
      
      try {
        const userId = this.getUserId();
        const params = {
          page: this.pagination.page,
          page_size: this.pagination.pageSize,
          keyword: this.searchForm.keyword || undefined,
          status: this.searchForm.status || undefined,
          template_type: this.searchForm.template_type || undefined
        };
        
        // 过滤掉undefined参数
        Object.keys(params).forEach(key => {
          if (params[key] === undefined) {
            delete params[key];
          }
        });
        
        const response = await this.$axios.get('/quick-assessment/list', {
          headers: {
            'X-User-ID': userId
          },
          params
        });
        
        const payload = response.data || {};
        // 兼容旧格式（直接返回数组）与新格式（{items, total, ...}）
        const items = Array.isArray(payload) ? payload : (payload.items || []);

        this.tableData = items;

        if (Array.isArray(payload)) {
          this.pagination.total = items.length;
          this.calculateStatistics();
        } else {
          this.pagination.total = payload.total || 0;
          this.totalCount = payload.total || 0;
          this.activeCount = payload.active_count || 0;
          this.endedCount = payload.ended_count || 0;
        }
        
      } catch (error) {
        console.error('获取测评列表失败:', error);
        this.$message.error('获取测评列表失败，请检查网络连接');
        this.tableData = [];
        this.pagination.total = 0;
        this.totalCount = 0;
        this.activeCount = 0;
        this.endedCount = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 计算统计信息
    calculateStatistics() {
      this.totalCount = this.tableData.length;
      this.activeCount = this.tableData.filter(item => item.status === 'active').length;
      this.endedCount = this.tableData.filter(item => item.status === 'ended').length;
    },
    
    // 获取总参与人数
    getTotalParticipants() {
      return this.tableData.reduce((total, item) => {
        return total + (item.participant_count || 0);
      }, 0);
    },
    
    // 搜索处理
    handleSearch() {
      this.pagination.page = 1;
      this.fetchAssessments();
    },
    
    // 重置搜索
    handleReset() {
      this.searchForm = {
        keyword: '',
        status: null,
        template_type: null
      };
      this.pagination.page = 1;
      this.fetchAssessments();
    },
    
    // 分页大小变化
    handleSizeChange(size) {
      this.pagination.pageSize = size;
      this.fetchAssessments();
    },
    
    // 页码变化
    handlePageChange(page) {
      this.pagination.page = page;
      this.fetchAssessments();
    },
    
    // 查看统计
    async handleViewStats(row) {
      this.$set(row, 'viewStatsLoading', true);
      this.currentAssessment = row;
      
      try {
        await this.loadAssessmentStats(row.id);
        const baseUrl = window.location.origin;
        const join_url = `${baseUrl}/quick-exam-show?code=${row.access_code}`;
        this.join_url = join_url;
        this.access_code = row.access_code;
        
        // 生成二维码
        this.qrCodeImageUrl = await QRCode.toDataURL(join_url, {
          width: 300,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#ffffff'
          }
        });
        this.statsDialogVisible = true;

        // 如果测评正在进行中，启动轮询
        if (row.status === 'active') {
          this.startPolling(row.id);
        }
      } catch (error) {
        console.error('加载统计信息失败:', error);
        const detail = error.response?.data?.detail || error.response?.data?.message || error.message;
        this.$message.error(`加载统计信息失败：${detail || '请稍后重试'}`);
      } finally {
        this.$set(row, 'viewStatsLoading', false);
      }
    },
    
    // 加载测评统计
    async loadAssessmentStats(assessmentId) {
      this.statsLoading = true;
      
      try {
        const userId = this.getUserId();
        const response = await this.$axios.get(`/quick-assessment/stats/${assessmentId}`, {
          headers: {
            'X-User-ID': userId
          }
        });
        
        this.currentAssessmentStats = response.data;
        
        // 计算最大提交数（用于图表）
        if (this.currentAssessmentStats.submission_over_time) {
          this.maxSubmissionCount = Math.max(...this.currentAssessmentStats.submission_over_time.map(item => item.count));
        }
        
        // 如果测评已结束，停止轮询
        if (this.currentAssessmentStats.status === 'ended' || this.currentAssessment?.status === 'ended') {
          this.stopPolling();
        }
        
      } catch (error) {
        console.error('获取测评统计失败:', error);
        // 把后端返回的真实原因显示出来，方便排查
        const detail = error.response?.data?.detail || error.response?.data?.message || error.message;
        this.$message.error(`获取测评统计失败：${detail || '请稍后重试'}`);
        throw error;
      } finally {
        this.statsLoading = false;
      }
    },
    
    // 查看详细统计
    async handleViewDetailedStats() {
      if (!this.currentAssessment) return;
      
      this.detailedStatsLoading = true;
      this.detailedStatsDialogVisible = true;
      this.detailedStatsActiveTab = 'overview';
      
      try {
        const userId = this.getUserId();
        const response = await this.$axios.get(`/quick-assessment/detailed-stats/${this.currentAssessment.id}`, {
          headers: {
            'X-User-ID': userId
          }
        });
        
        this.currentDetailedStats = response.data;
      } catch (error) {
        console.error('获取详细统计失败:', error);
        this.$message.error('获取详细统计失败');
        this.detailedStatsDialogVisible = false;
      } finally {
        this.detailedStatsLoading = false;
      }
    },
    
    // 查看学生详情
    async handleViewStudentDetail(student) {
      if (!this.currentAssessment || !student) return;
      
      this.studentDetailLoading = true;
      this.studentDetailDialogVisible = true;
      
      try {
        const userId = this.getUserId();
        const response = await this.$axios.get(
          `/quick-assessment/student-detail/${this.currentAssessment.id}/${student.student_id}`, 
          {
            headers: {
              'X-User-ID': userId
            }
          }
        );
        
        this.currentStudentDetail = response.data;
      } catch (error) {
        console.error('获取学生详情失败:', error);
        this.$message.error('获取学生详情失败');
        this.studentDetailDialogVisible = false;
      } finally {
        this.studentDetailLoading = false;
      }
    },
    
    // 刷新统计
    async refreshStats() {
      if (this.currentAssessment) {
        await this.loadAssessmentStats(this.currentAssessment.id);
        this.$message.success('统计已刷新');
      }
    },
    
    // 开始轮询
    startPolling(assessmentId) {
      this.stopPolling(); // 先停止之前的轮询
      this.pollingEnabled = true;
      
      console.log(`开始轮询测评 ${assessmentId} 的统计，间隔 ${this.pollingIntervalTime}ms`);
      
      this.pollingInterval = setInterval(async () => {
        if (!this.pollingEnabled || !this.statsDialogVisible) {
          console.log('轮询停止：对话框已关闭或轮询被禁用');
          this.stopPolling();
          return;
        }
        
        try {
          console.log(`轮询获取测评 ${assessmentId} 的统计...`);
          await this.loadAssessmentStats(assessmentId);
        } catch (error) {
          console.error('轮询获取统计失败:', error);
        }
      }, this.pollingIntervalTime);
    },
    
    // 停止轮询
    stopPolling() {
      this.pollingEnabled = false;
      if (this.pollingInterval) {
        clearInterval(this.pollingInterval);
        this.pollingInterval = null;
        console.log('轮询已停止');
      }
    },
    
    // 处理统计对话框关闭
    handleStatsDialogClose() {
      this.stopPolling();
      this.statsDialogVisible = false;
    },
    
    // 处理详细统计对话框关闭
    handleDetailedStatsDialogClose() {
      this.detailedStatsDialogVisible = false;
      this.currentDetailedStats = null;
    },
    
    // 处理学生详情对话框关闭
    handleStudentDetailDialogClose() {
      this.studentDetailDialogVisible = false;
      this.currentStudentDetail = null;
    },
    
    // 切换自动刷新
    toggleAutoRefresh() {
      this.statsAutoRefresh = !this.statsAutoRefresh;
      
      if (this.statsAutoRefresh && this.currentAssessment && this.currentAssessment.status === 'active') {
        this.startPolling(this.currentAssessment.id);
        this.$message.success('已开启自动刷新');
      } else {
        this.stopPolling();
        this.$message.info('已关闭自动刷新');
      }
    },
    
    // 结束测评
    async handleEndAssessment(row) {
      this.$set(row, 'endLoading', true);
      
      try {
        const userId = this.getUserId();
        const response = await this.$axios.post(`/quick-assessment/end/${row.id}`, {}, {
          headers: {
            'X-User-ID': userId
          }
        });
        
        if (response.data.success) {
          this.$message.success('测评已结束');
          row.status = 'ended';
          row.status_display = '已结束';
          row.ended_at = new Date().toISOString();
          
          // 如果正在查看这个测评的统计，停止轮询
          if (this.currentAssessment && this.currentAssessment.id === row.id) {
            this.stopPolling();
            // 刷新统计数据显示最新状态
            await this.loadAssessmentStats(row.id);
          }
          
          // 重新计算统计
          this.calculateStatistics();
        } else {
          this.$message.error(response.data.message || '结束测评失败');
        }
      } catch (error) {
        console.error('结束测评失败:', error);
        
        if (error.response && error.response.data) {
          this.$message.error(error.response.data.message || '结束测评失败');
        } else {
          this.$message.error('结束测评失败，请检查网络连接');
        }
      } finally {
        this.$set(row, 'endLoading', false);
      }
    },
    
    // 重新开始测评
    async handleRestartAssessment(row) {
      this.$set(row, 'restartLoading', true);
      
      try {
        const userId = this.getUserId();
        const response = await this.$axios.post(`/quick-assessment/restart/${row.id}`, {}, {
          headers: {
            'X-User-ID': userId
          }
        });
        
        if (response.data.success) {
          this.$message.success('测评已重新开始');
          row.status = 'active';
          row.status_display = '进行中';
          row.ended_at = null;
          
          // 如果正在查看这个测评的统计，启动轮询
          if (this.currentAssessment && this.currentAssessment.id === row.id && this.statsAutoRefresh) {
            this.startPolling(row.id);
            // 刷新统计数据显示最新状态
            await this.loadAssessmentStats(row.id);
          }
          
          // 重新计算统计
          this.calculateStatistics();
        } else {
          this.$message.error(response.data.message || '重新开始测评失败');
        }
      } catch (error) {
        console.error('重新开始测评失败:', error);
        
        if (error.response && error.response.data) {
          this.$message.error(error.response.data.message || '重新开始测评失败');
        } else {
          this.$message.error('重新开始测评失败，请检查网络连接');
        }
      } finally {
        this.$set(row, 'restartLoading', false);
      }
    },
    
    // 查看二维码
    async handleViewQRCode(row) {
      this.currentQRAssessment = row;
      this.qrcodeDialogVisible = true;
      this.qrCodeImageUrl = null;
      
      console.log(row);
      
      const baseUrl = window.location.origin;
      const join_url = `${baseUrl}/quick-exam-show?code=${row.access_code}`;
      this.join_url = join_url;
      this.access_code = row.access_code;
      this.currentQRAssessment.join_url = join_url;
      
      // 生成二维码
      this.qrCodeImageUrl = await QRCode.toDataURL(join_url, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      });
    },
    
    // 删除测评
    async handleDelete(id) {
      try {
        const userId = this.getUserId();
        const response = await this.$axios.delete(`/quick-assessment/delete/${id}`, {
          headers: {
            'X-User-ID': userId
          }
        });
        
        if (response.data.success) {
          this.$message.success('删除成功');
          this.fetchAssessments();
        } else {
          this.$message.error(response.data.message || '删除失败');
        }
      } catch (error) {
        console.error('删除失败:', error);
        
        if (error.response && error.response.data) {
          this.$message.error(`删除失败: ${error.response.data.message || '未知错误'}`);
        } else {
          this.$message.error('删除失败，请检查网络连接');
        }
      }
    },
    
    // 打开导出成绩弹窗
    async handleExportScores(row) {
      if (!row || !row.id) {
        this.$message.warning('请先选择要导出成绩的测评');
        return;
      }

      this.exportTarget = row;
      this.exportForm.class_name = '';
      this.exportForm.include_unsubmitted = false;
      this.exportClassOptions = [];
      this.exportDialogVisible = true;

      await this.loadExportClassOptions(row.id);
    },

    // 加载可用于筛选的班级列表
    async loadExportClassOptions(assessmentId) {
      this.exportClassLoading = true;
      try {
        const userId = this.getUserId();
        const response = await this.$axios.get(`/quick-assessment/class-options/${assessmentId}`, {
          headers: { 'X-User-ID': userId }
        });

        const data = response.data || {};
        if (data.success === false) {
          throw new Error(data.message || '获取班级列表失败');
        }
        this.exportClassOptions = data.classes || [];
      } catch (error) {
        console.error('获取班级列表失败:', error);
        this.$message.warning('获取班级列表失败，可在导出后手动筛选');
        this.exportClassOptions = [];
      } finally {
        this.exportClassLoading = false;
      }
    },

    // 确认导出成绩
    async confirmExportScores() {
      if (!this.exportTarget || !this.exportTarget.id) return;

      this.exporting = true;
      try {
        const userId = this.getUserId();
        const params = {};
        if (this.exportForm.class_name) {
          params.class_name = this.exportForm.class_name;
        }
        if (this.exportForm.include_unsubmitted) {
          params.include_unsubmitted = true;
        }

        const response = await this.$axios.get(
          `/quick-assessment/export-scores/${this.exportTarget.id}`,
          {
            headers: { 'X-User-ID': userId },
            params,
            responseType: 'blob'
          }
        );

        // 后端返回 JSON 错误时（blob 形式），给出明确提示
        if (response.data && response.data.type && response.data.type.indexOf('application/json') !== -1) {
          const text = await response.data.text();
          let message = '导出失败';
          try {
            const parsed = JSON.parse(text);
            message = parsed.detail || parsed.message || message;
          } catch (e) {
            message = text || message;
          }
          throw new Error(message);
        }

        const filename = this.resolveExportFilename(response.headers);

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        this.$message.success('成绩单导出成功，文件已开始下载');
        this.exportDialogVisible = false;
      } catch (error) {
        console.error('导出成绩单失败:', error);
        this.$message.error(`导出失败：${error.message || '请稍后重试'}`);
      } finally {
        this.exporting = false;
      }
    },

    // 从响应头解析文件名
    resolveExportFilename(headers = {}, fallbackName = '成绩单') {
      const disposition = headers['content-disposition'] || '';
      const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
      if (utf8Match) {
        try {
          return decodeURIComponent(utf8Match[1]);
        } catch (e) {
          return utf8Match[1];
        }
      }
      const normalMatch = /filename="?([^";]+)"?/i.exec(disposition);
      if (normalMatch) {
        return normalMatch[1];
      }
      const title = (this.exportTarget && this.exportTarget.title) || '快速测评';
      return `${title}_${fallbackName}_${this.formatDate(new Date(), 'filename')}.xlsx`;
    },

    // 导出测评汇总（Excel，按当前筛选条件导出全部）
    async exportData() {
      this.listExporting = true;

      try {
        const userId = this.getUserId();
        const params = {};
        if (this.searchForm.keyword) params.keyword = this.searchForm.keyword;
        if (this.searchForm.status) params.status = this.searchForm.status;
        if (this.searchForm.template_type) params.template_type = this.searchForm.template_type;

        const response = await this.$axios.get('/quick-assessment/export-list', {
          headers: { 'X-User-ID': userId },
          params,
          responseType: 'blob'
        });

        // 后端返回 JSON 错误时的处理
        if (response.data && response.data.type && response.data.type.indexOf('application/json') !== -1) {
          const text = await response.data.text();
          let message = '导出失败';
          try {
            const parsed = JSON.parse(text);
            message = parsed.detail || parsed.message || message;
          } catch (e) {
            message = text || message;
          }
          throw new Error(message);
        }

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', this.resolveExportFilename(response.headers, '汇总'));
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);

        this.$message.success('测评汇总导出成功，文件已开始下载');
      } catch (error) {
        console.error('导出测评汇总失败:', error);
        this.$message.error(`导出失败：${error.message || '请稍后重试'}`);
      } finally {
        this.listExporting = false;
      }
    },
    
    // 返回题目管理
    handleBack() {
      this.$router.push('/manage/view-blank-random');
    },
    
    // 获取分数标签类型
    getScoreTagType(score) {
      if (score >= 20) return 'success';
      if (score >= 15) return 'warning';
      if (score >= 10) return '';
      return 'danger';
    },
    
    // 格式化日期
    formatDate(date, format = 'full') {
      if (!date) return '';
      
      const d = new Date(date);
      
      // 检查日期是否有效
      if (isNaN(d.getTime())) {
        return '无效日期';
      }
      
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const seconds = String(d.getSeconds()).padStart(2, '0');
      
      switch (format) {
        case 'date':
          return `${year}-${month}-${day}`;
        case 'time':
          return `${hours}:${minutes}:${seconds}`;
        case 'short':
          return `${month}-${day} ${hours}:${minutes}`;
        case 'filename':
          return `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
        case 'full':
        default:
          return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      }
    },
    
    // 格式化时间（分钟转时分秒）
    formatTime(minutes) {
      if (!minutes || minutes === 0) return '0分钟';
      
      const hours = Math.floor(minutes / 60);
      const mins = Math.floor(minutes % 60);
      const secs = Math.floor((minutes * 60) % 60);
      
      if (hours > 0) {
        return `${hours}小时${mins}分钟`;
      } else if (mins > 0) {
        return `${mins}分钟${secs}秒`;
      } else {
        return `${secs}秒`;
      }
    },
    
    // 获取老师头像URL
    getTeacherAvatar(row) {
      // 使用DiceBear头像服务
      return `https://api.dicebear.com/7.x/avataaars/svg?seed=${row.teacher_id || 'teacher'}`;
    },
    
    // 复制接入码
    copyAccessCode(code) {
      navigator.clipboard.writeText(code)
        .then(() => {
          this.$message.success('接入码已复制到剪贴板');
        })
        .catch(err => {
          console.error('复制失败:', err);
          this.$message.error('复制失败，请手动复制');
        });
    },
    
    // 复制加入链接
    copyJoinUrl() {
      if (this.currentQRAssessment && this.currentQRAssessment.join_url) {
        navigator.clipboard.writeText(this.currentQRAssessment.join_url)
          .then(() => {
            this.$message.success('加入链接已复制到剪贴板');
          })
          .catch(err => {
            console.error('复制失败:', err);
            this.$message.error('复制失败，请手动复制');
          });
      }
    },
    
    // 下载二维码
    downloadQRCode() {
      if (!this.qrCodeImageUrl) return;
      
      const link = document.createElement('a');
      link.href = this.qrCodeImageUrl;
      link.download = `quick_assessment_${this.currentQRAssessment.access_code}_qrcode.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      this.$message.success('二维码已下载');
    },
    
    // 获取分布宽度
    getDistributionWidth(count) {
      if (!this.currentAssessmentStats || !this.currentAssessmentStats.score_distribution) return 0;
      
      const maxCount = Math.max(...this.currentAssessmentStats.score_distribution.map(item => item.count));
      if (maxCount === 0) return 0;
      
      return (count / maxCount) * 100;
    },
    
    // 获取难度等级颜色
    getDifficultyLevelColor(level) {
      const colors = {
        '容易': '#67C23A',
        '中等': '#E6A23C',
        '较难': '#F56C6C',
        '困难': '#909399'
      };
      return colors[level] || '#909399';
    },
    // 获取分数柱状图颜色
    getScoreBarColor(range) {
      const score = parseInt(range.split('-')[0]);
      if (score >= 80) return '#67C23A';
      if (score >= 60) return '#E6A23C';
      if (score >= 40) return '#F56C6C';
      return '#909399';
    },
    
    // 获取正确率颜色
    getAccuracyColor(accuracy) {
      if (accuracy >= 80) return '#67C23A';
      if (accuracy >= 60) return '#E6A23C';
      if (accuracy >= 40) return '#F56C6C';
      return '#909399';
    }
  }
};
</script>

<style lang="scss" scoped>
.quick-assessment-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 60px);
  
  .header-container {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 20px;
    
    .header-left {
      .page-title {
        margin: 0 0 8px 0;
        color: #303133;
        font-size: 24px;
        font-weight: 600;
      }
      
      .page-description {
        margin: 0;
        color: #909399;
        font-size: 14px;
      }
    }
    
    .header-right {
      display: flex;
      gap: 10px;
      
      .back-btn {
        background: linear-gradient(135deg, #909399 0%, #a6a9ad 100%);
        border: none;
        box-shadow: 0 2px 6px rgba(144, 147, 153, 0.3);
        
        &:hover {
          background: linear-gradient(135deg, #a6a9ad 0%, #909399 100%);
          box-shadow: 0 4px 12px rgba(144, 147, 153, 0.4);
        }
      }
    }
  }
  
  .search-container {
    margin-bottom: 20px;
    
    .search-card {
      border-radius: 8px;
      border: 1px solid #e4e7ed;
      
      .search-form {
        .search-item {
          .search-label {
            display: block;
            margin-bottom: 8px;
            color: #606266;
            font-size: 14px;
            font-weight: 500;
          }
          
          .search-buttons {
            display: flex;
            gap: 10px;
            margin-top: 28px;
          }
        }
      }
    }
  }
  
  .statistics-container {
    margin-bottom: 20px;
    
    .stat-card {
      border-radius: 8px;
      transition: all 0.3s ease;
      
      &:hover {
        transform: translateY(-4px);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
      }
      
      .stat-content {
        display: flex;
        align-items: center;
        
        .stat-icon {
          width: 50px;
          height: 50px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 15px;
          background: rgba(64, 158, 255, 0.1);
          
          i {
            font-size: 24px;
          }
        }
        
        .stat-info {
          flex: 1;
          
          .stat-value {
            font-size: 24px;
            font-weight: bold;
            color: #303133;
            margin-bottom: 4px;
          }
          
          .stat-label {
            font-size: 14px;
            color: #909399;
          }
        }
      }
      
      &.stat-card-0 .stat-icon {
        background: rgba(64, 158, 255, 0.1);
      }
      
      &.stat-card-1 .stat-icon {
        background: rgba(103, 194, 58, 0.1);
      }
      
      &.stat-card-2 .stat-icon {
        background: rgba(144, 147, 153, 0.1);
      }
      
      &.stat-card-3 .stat-icon {
        background: rgba(230, 162, 60, 0.1);
      }
    }
  }
  
  .table-container {
    .table-card {
      border-radius: 8px;
      border: 1px solid #e4e7ed;
      
      .table-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
        
        .table-title {
          font-size: 18px;
          font-weight: 600;
          color: #303133;
          display: flex;
          align-items: center;
          gap: 10px;
        }
      }
      
      .assessment-table {
        .id-column {
          font-family: 'Courier New', monospace;
          color: #909399;
          font-weight: bold;
        }
        
        .title-cell {
          .title-text {
            font-weight: 500;
            color: #303133;
            margin-bottom: 4px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          
          .subtitle {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 12px;
            
            .template-title {
              color: #909399;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
          }
        }
        
        .access-code-cell {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          
          .access-code-value {
            font-family: 'Courier New', monospace;
            font-weight: bold;
            color: #409EFF;
            letter-spacing: 1px;
          }
          
          .copy-btn {
            padding: 0;
            width: 20px;
            height: 20px;
          }
        }
        
        .empty-text {
          color: #c0c4cc;
          font-style: italic;
        }
        
        .teacher-info {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          
          .teacher-avatar {
            background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
            color: white;
            font-weight: bold;
          }
          
          .teacher-name {
            font-size: 13px;
            color: #606266;
          }
        }
        
        .time-cell {
          .time-sub {
            font-size: 12px;
            color: #909399;
            margin-top: 2px;
          }
        }
        
        .participation-info {
          .participation-item {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            margin-bottom: 4px;
            
            &:last-child {
              margin-bottom: 0;
            }
            
            i {
              font-size: 12px;
              color: #909399;
            }
            
            .participation-value {
              font-weight: bold;
              color: #303133;
            }
            
            .participation-label {
              font-size: 12px;
              color: #909399;
            }
          }
        }
        
        .action-buttons {
          display: flex;
          justify-content: center;
          gap: 8px;
          
          .el-button--text {
            padding: 5px 0;
            min-height: 0;
          }
        }
      }
      
      .pagination-container {
        margin-top: 20px;
        display: flex;
        justify-content: center;
      }
    }
  }
  
  .stats-dialog {
    .stat-card-small {
      margin-bottom: 0;
      
      .stat-content {
        display: flex;
        align-items: center;
        
        .stat-icon {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 12px;
          background: rgba(64, 158, 255, 0.1);
        }
        
        .stat-info {
          flex: 1;
          
          .stat-value {
            font-size: 20px;
            font-weight: bold;
            color: #303133;
            margin-bottom: 2px;
          }
          
          .stat-label {
            font-size: 12px;
            color: #909399;
          }
        }
      }
    }
    
    .section-title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
      margin: 20px 0 12px 0;
      padding-bottom: 8px;
      border-bottom: 1px solid #e4e7ed;
    }
    
    .participants-section {
      ::v-deep .el-table__body-wrapper {
        max-height: 300px;
        overflow-y: auto;
      }
    }
    
    .score-distribution-section {
      .distribution-chart {
        .distribution-item {
          display: flex;
          align-items: center;
          margin-bottom: 12px;
          
          &:last-child {
            margin-bottom: 0;
          }
          
          .distribution-range {
            width: 80px;
            font-size: 12px;
            color: #606266;
          }
          
          .distribution-bar-container {
            flex: 1;
            height: 24px;
            background: #f5f7fa;
            border-radius: 4px;
            overflow: hidden;
            
            .distribution-bar {
              height: 100%;
              display: flex;
              align-items: center;
              justify-content: flex-end;
              padding-right: 8px;
              transition: width 0.5s ease;
              
              &.distribution-bar-0 {
                background: linear-gradient(90deg, #f0f9ff 0%, #409EFF 100%);
              }
              &.distribution-bar-1 {
                background: linear-gradient(90deg, #f0fff3 0%, #67C23A 100%);
              }
              &.distribution-bar-2 {
                background: linear-gradient(90deg, #fff7e6 0%, #E6A23C 100%);
              }
              &.distribution-bar-3 {
                background: linear-gradient(90deg, #fff2f0 0%, #F56C6C 100%);
              }
              &.distribution-bar-4 {
                background: linear-gradient(90deg, #f9f0ff 0%, #8A2BE2 100%);
              }
              
              .distribution-count {
                font-size: 12px;
                color: white;
                font-weight: bold;
                text-shadow: 1px 1px 1px rgba(0, 0, 0, 0.3);
              }
            }
          }
        }
      }
    }
    
    .submission-trend-section {
      .trend-chart {
        display: flex;
        align-items: flex-end;
        height: 200px;
        border-bottom: 1px solid #e4e7ed;
        padding-bottom: 20px;
        
        .trend-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          margin: 0 4px;
          
          .trend-time {
            font-size: 12px;
            color: #909399;
            margin-bottom: 8px;
          }
          
          .trend-bar-container {
            width: 100%;
            height: 150px;
            display: flex;
            align-items: flex-end;
            
            .trend-bar {
              width: 100%;
              background: linear-gradient(to top, #409EFF 0%, #66b1ff 100%);
              border-radius: 4px 4px 0 0;
              display: flex;
              align-items: center;
              justify-content: center;
              transition: height 0.5s ease;
              
              .trend-count {
                font-size: 12px;
                color: white;
                font-weight: bold;
                margin-top: -20px;
              }
            }
          }
        }
      }
    }
    
    .empty-stats {
      padding: 40px 0;
    }
  }
  
  .qrcode-dialog {
    .qrcode-content {
      .join-url {
        .join-url-input {
          ::v-deep .el-input-group__append {
            padding: 0;
            width: 20px;
            
            .el-button {
              padding: 0 15px;
              margin: 5px -8px;
            }
          }
        }
      }
    }
  }
}

.assessment-info {
  text-align: center;
  margin-bottom: 20px;
  
  h4 {
    margin: 0 0 12px 0;
    color: #303133;
  }
  
  p {
    margin: 8px 0;
    color: #606266;
  }
}

.qrcode-display {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
  
  .qrcode-image-container {
    padding: 12px;
    background: white;
    border-radius: 8px;
    border: 1px solid #e4e7ed;
    
    .qrcode-image {
      width: 300px;
      height: 300px;
      object-fit: contain;
    }
  }
  
  .qrcode-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 300px;
    height: 300px;
    background: #f5f7fa;
    border-radius: 8px;
    border: 1px dashed #dcdfe6;
    color: #909399;
    
    i {
      font-size: 40px;
      margin-bottom: 12px;
      animation: rotate 2s linear infinite;
    }
    
    @keyframes rotate {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
  }
}
// 响应式设计
@media (max-width: 768px) {
  .quick-assessment-container {
    padding: 10px;
    
    .header-container {
      flex-direction: column;
      gap: 15px;
      
      .header-left {
        .page-title {
          font-size: 20px;
        }
      }
      
      .header-right {
        width: 100%;
        justify-content: flex-start;
      }
    }
    
    .search-container {
      .search-form {
        .search-item {
          .search-buttons {
            margin-top: 0;
          }
        }
      }
    }
    
    .statistics-container {
      .stat-card {
        .stat-content {
          .stat-icon {
            width: 40px;
            height: 40px;
            margin-right: 10px;
            
            i {
              font-size: 20px;
            }
          }
          
          .stat-info {
            .stat-value {
              font-size: 20px;
            }
          }
        }
      }
    }
    
    .assessment-table {
      ::v-deep .el-table__header-wrapper,
      ::v-deep .el-table__body-wrapper {
        overflow-x: auto;
      }
      
      ::v-deep .el-table__body-wrapper {
        min-height: 300px;
      }
    }
    
    .stats-dialog {
      .stats-overview {
        .el-col {
          margin-bottom: 12px;
        }
      }
      
      .submission-trend-section {
        .trend-chart {
          .trend-item {
            .trend-time {
              font-size: 10px;
            }
          }
        }
      }
    }
  }
}

/* 添加控制栏样式 */
.stats-controls {
  margin-bottom: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #e4e7ed;
}

.polling-indicator {
  color: #67C23A;
  font-size: 12px;
  display: flex;
  align-items: center;
  animation: fadeInOut 1.5s infinite;
}

@keyframes fadeInOut {
  0%, 100% { opacity: 0.7; }
  50% { opacity: 1; }
}

/* 详细统计对话框样式 */
.detailed-stats-dialog {
  .tab-content {
    padding: 20px 0;
  }
  
  .section-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    margin: 20px 0 12px 0;
    padding-bottom: 8px;
    border-bottom: 1px solid #e4e7ed;
  }
  
  .score-details {
    margin-top: 20px;
    
    .score-detail-item {
      background: #f8f9fa;
      border-radius: 8px;
      padding: 15px;
      text-align: center;
      border: 1px solid #e0e0e0;
      
      .detail-label {
        font-size: 12px;
        color: #909399;
        margin-bottom: 5px;
      }
      
      .detail-value {
        font-size: 20px;
        font-weight: bold;
        color: #409EFF;
      }
    }
  }
  
  .time-stat-card {
    .time-stat-content {
      display: flex;
      align-items: center;
      
      .time-stat-icon {
        width: 40px;
        height: 40px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: 12px;
        background: rgba(64, 158, 255, 0.1);
      }
      
      .time-stat-info {
        .time-stat-value {
          font-size: 20px;
          font-weight: bold;
          color: #303133;
          margin-bottom: 2px;
        }
        
        .time-stat-label {
          font-size: 12px;
          color: #909399;
        }
      }
    }
  }
  
  .accuracy-chart {
    .chart-container {
      display: flex;
      align-items: flex-end;
      height: 200px;
      border-bottom: 1px solid #e4e7ed;
      padding-top: 20px;
      
      .chart-item {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        margin: 0 10px;
        
        .chart-label {
          font-size: 12px;
          color: #606266;
          margin-bottom: 8px;
        }
        
        .chart-bar-container {
          width: 100%;
          height: 150px;
          display: flex;
          align-items: flex-end;
          
          .chart-bar {
            width: 100%;
            border-radius: 4px 4px 0 0;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: height 0.5s ease;
            
            .chart-value {
              font-size: 12px;
              color: white;
              font-weight: bold;
              margin-top: -20px;
            }
            
            &.chart-bar-0 {
              background: linear-gradient(to top, #409EFF 0%, #66b1ff 100%);
            }
            &.chart-bar-1 {
              background: linear-gradient(to top, #67C23A 0%, #85ce61 100%);
            }
            &.chart-bar-2 {
              background: linear-gradient(to top, #E6A23C 0%, #ebb563 100%);
            }
            &.chart-bar-3 {
              background: linear-gradient(to top, #F56C6C 0%, #f78989 100%);
            }
          }
        }
      }
    }
  }
  
  .student-search {
    margin-bottom: 20px;
  }
}

/* 学生详情对话框样式 */
.student-detail-dialog {
  .student-basic-info {
    margin-bottom: 20px;
  }
  
  .score-info-section {
    margin-bottom: 20px;
    
    .score-card {
      .score-content {
        display: flex;
        align-items: center;
        
        .score-icon {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 12px;
          background: rgba(64, 158, 255, 0.1);
        }
        
        .score-info {
          .score-value {
            font-size: 20px;
            font-weight: bold;
            color: #303133;
            margin-bottom: 2px;
          }
          
          .score-label {
            font-size: 12px;
            color: #909399;
          }
        }
      }
    }
  }
  
  .question-detail-section {
    margin-bottom: 20px;
    
    .question-content {
      padding: 15px;
      background: #f8f9fa;
      border-radius: 8px;
      border: 1px solid #e0e0e0;
      line-height: 1.6;
    }
    
    .parameters-section,
    .knowledge-section {
      margin-top: 15px;
      
      h4 {
        margin: 0 0 8px 0;
        color: #606266;
        font-size: 14px;
        font-weight: 600;
      }
    }
  }
  
  .answer-detail-section {
    .answer-comparison {
      display: flex;
      align-items: center;
      justify-content: center;
      
      .student-answer {
        padding: 4px 8px;
        background: #f0f9ff;
        border-radius: 4px;
        border: 1px solid #a0cfff;
        
        &.wrong-answer {
          background: #fef0f0;
          border-color: #fbc4c4;
          color: #f56c6c;
        }
      }
      
      .correct-answer {
        padding: 4px 8px;
        background: #f0f9ff;
        border-radius: 4px;
        border: 1px solid #a0cfff;
        color: #409EFF;
      }
    }
  }
}

/* 导出成绩弹窗 */
.export-dialog {
  .export-assessment-title {
    color: #303133;
    font-size: 14px;
    line-height: 24px;
    word-break: break-all;
  }

  .export-empty-hint {
    margin-top: 10px;
    padding: 8px 12px;
    background: #fdf6ec;
    border: 1px solid #f5dab1;
    border-radius: 4px;
    color: #e6a23c;
    font-size: 12px;
  }
}
</style>