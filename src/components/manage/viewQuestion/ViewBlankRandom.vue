<template>
  <div class="random-question-container">
    <!-- 头部操作区域 -->
    <div class="header-container">
      <div class="header-left">
        <h2 class="page-title">随机参数题目管理</h2>
        <p class="page-description">管理已创建的随机参数填空题模板，支持查看、搜索、删除等操作</p>
      </div>
      
      <div class="header-right">
        <el-button 
          type="primary" 
          icon="el-icon-circle-plus-outline" 
          @click="handleCreate"
          class="create-btn"
        >
          新建模板
        </el-button>
        
        <el-button 
          type="success" 
          icon="el-icon-refresh" 
          @click="fetchTemplates"
          :loading="loading"
        >
          刷新
        </el-button>
      </div>
    </div>
    
    <!-- 快速测评功能提示 -->
    <el-alert
      title="课堂快速测评功能"
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 20px;"
    >
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span>选择题目快速发布，学生扫码答题，实时查看答题统计</span>
        <el-button 
          type="primary" 
          size="mini" 
          @click="handleOpenQuickAssessmentList"
        >
          查看已发布的测评
        </el-button>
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
                  placeholder="请输入标题、内容或备注"
                  clearable
                  @clear="handleSearch"
                  @keyup.enter.native="handleSearch"
                  prefix-icon="el-icon-search"
                />
              </div>
            </el-col>
            
            <el-col :xs="24" :sm="12" :md="8" :lg="3">
              <div class="search-item">
                <label class="search-label">难度筛选</label>
                <el-select
                  v-model="searchForm.difficulty"
                  placeholder="全部难度"
                  clearable
                  @change="handleSearch"
                  style="width: 100%"
                >
                  <el-option
                    v-for="item in difficultyOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </div>
            </el-col>
            
            <el-col :xs="24" :sm="12" :md="8" :lg="3">
              <div class="search-item">
                <label class="search-label">状态筛选</label>
                <el-select
                  v-model="searchForm.status"
                  placeholder="全部状态"
                  clearable
                  @change="handleSearch"
                  style="width: 100%"
                >
                  <el-option
                    v-for="item in statusOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </div>
            </el-col>
            
            <el-col :xs="24" :sm="12" :md="8" :lg="4">
              <div class="search-item">
                <label class="search-label">创建者</label>
                <el-input :disabled="$store.state.User.duty != 2"
                  v-model="searchForm.createdBy"
                  placeholder="请输入用户姓名"
                  clearable
                  @clear="handleSearch"
                  @keyup.enter.native="handleSearch"
                />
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
    <div class="statistics-container" v-if="statistics.total_count > 0">
      <el-row :gutter="20">
        <el-col :xs="12" :sm="4" v-for="(item, index) in statCards" :key="index">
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
            模板列表
            <el-tag v-if="pagination.total > 0" type="info" size="small">
              共 {{ pagination.total }} 条记录
            </el-tag>
          </div>
          
          <div class="table-actions">
            <el-button
              size="small"
              icon="el-icon-upload2"
              @click="openImportDialog"
            >
              导入
            </el-button>
            <el-dropdown
              trigger="click"
              @command="handleExportCommand"
              style="margin-left: 10px;"
            >
              <el-button
                size="small"
                icon="el-icon-download"
                :loading="exporting"
                :disabled="tableData.length === 0"
              >
                导出<i class="el-icon-arrow-down el-icon--right"></i>
              </el-button>
              <el-dropdown-menu slot="dropdown">
                <el-dropdown-item command="all" icon="el-icon-download">
                  导出全部（当前筛选条件）
                </el-dropdown-item>
                <el-dropdown-item command="page" icon="el-icon-document">
                  仅导出本页（{{ tableData.length }} 条）
                </el-dropdown-item>
              </el-dropdown-menu>
            </el-dropdown>
          </div>
        </div>
        
        <el-table
          v-loading="loading"
          :data="tableData"
          :header-cell-style="{background: '#f5f7fa', color: '#606266'}"
          stripe
          style="width: 100%"
          class="question-table"
        >
          <!-- <el-table-column
            prop="id"
            label="ID"
            width="80"
            align="center"
            sortable
          >
            <template slot-scope="scope">
              <span class="id-column">{{ scope.row.id }}</span>
            </template>
          </el-table-column> -->
          <el-table-column
            type="index"
            width="40">
          </el-table-column>
          
          <el-table-column
            prop="title"
            label="标题"
            min-width="180"
          >
            <template slot-scope="scope">
              <div class="title-cell">
                <div class="title-text" :title="scope.row.title">
                  {{ scope.row.title || '未命名模板' }}
                </div>
                <div class="content-preview" v-if="scope.row.template_content">
                  {{ getContentPreview(scope.row.template_content) }}
                </div>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="difficulty"
            label="难度"
            width="100"
            align="center"
          >
            <template slot-scope="scope">
              <el-tag
                :type="getDifficultyTagType(scope.row.difficulty)"
                size="small"
                effect="dark"
              >
                {{ scope.row.difficulty_display }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column
            label="参数/填空"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <div class="count-info">
                <span class="count-item">
                  <i class="el-icon-s-operation"></i>
                  {{ scope.row.parameter_count }}
                </span>
                <span class="count-divider">/</span>
                <span class="count-item">
                  <i class="el-icon-edit-outline"></i>
                  {{ scope.row.blank_count }}
                </span>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="knowledge_names"
            label="知识点"
            min-width="150"
          >
            <template slot-scope="scope">
              <div v-if="scope.row.knowledge_names">
                <el-tag
                  v-for="(name, index) in scope.row.knowledge_names.split(',')"
                  :key="index"
                  size="mini"
                  type="info"
                  class="knowledge-tag"
                >
                  {{ name }}
                </el-tag>
              </div>
              <span v-else class="empty-text">未设置</span>
            </template>
          </el-table-column>

          <el-table-column
            label="状态"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <span class="creator-name">{{ scope.row.status_display }}</span>
            </template>
          </el-table-column>

          <el-table-column
            label="创建者"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <div v-if="scope.row.created_by_username" class="creator-info">
                <el-avatar
                  :size="24"
                  :src="getAvatarUrl(scope.row)"
                  class="creator-avatar"
                >
                  {{ scope.row.created_by_username.charAt(0) }}
                </el-avatar>
                <span class="creator-name">{{ scope.row.created_by_username }}</span>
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
            prop="usage_count"
            label="使用次数"
            width="100"
            align="center"
            sortable
          >
            <template slot-scope="scope">
              <el-tag
                :type="scope.row.usage_count > 0 ? 'success' : 'info'"
                size="small"
              >
                {{ scope.row.usage_count }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column
            label="操作"
            width="280"
            align="center"
            fixed="right"
          >
            <template slot-scope="scope">
              <div class="action-buttons">
                <!-- 快速发布按钮 -->
                <el-button v-if="scope.row.status==='published'"
                  type="text"
                  size="small"
                  style="color: #67C23A;"
                  icon="el-icon-video-play"
                  @click="handleQuickPublish(scope.row)"
                  :loading="scope.row.publishLoading"
                >
                  快速发布
                </el-button>
                
                <el-button
                  type="text"
                  size="small"
                  icon="el-icon-view"
                  @click="handleView(scope.row)"
                >
                  查看
                </el-button>
                
                <el-button
                  type="text"
                  size="small"
                  style="color: #E6A23C;"
                  icon="el-icon-edit"
                  @click="handleEdit(scope.row)"
                >
                  编辑
                </el-button>
                
                <el-popconfirm
                  title="确定要删除这个模板吗？创建的快速测评将同时被删除，此操作不可恢复。"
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
                    :disabled="scope.row.created_by !== $store.state.User.uid"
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
    
    <!-- 查看模板详情对话框 -->
    <el-dialog
      title="模板详情"
      :visible.sync="detailDialogVisible"
      width="800px"
      :close-on-click-modal="false"
      class="detail-dialog"
    >
      <div v-loading="detailLoading" v-if="currentTemplate">
        <!-- 基本信息 -->
        <div class="detail-section">
          <h3 class="detail-section-title">
            <i class="el-icon-document"></i>
            基本信息
          </h3>
          <el-row :gutter="20" class="detail-row">
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">模板ID：</label>
                <span class="detail-value">{{ currentTemplate.id }}</span>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">标题：</label>
                <span class="detail-value">{{ currentTemplate.title || '未命名' }}</span>
              </div>
            </el-col>
          </el-row>
          
          <el-row :gutter="20" class="detail-row">
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">难度：</label>
                <span class="detail-value">
                  <el-tag :type="getDifficultyTagType(currentTemplate.difficulty)" size="small">
                    {{ currentTemplate.difficulty_display }}
                  </el-tag>
                </span>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">使用次数：</label>
                <span class="detail-value">{{ currentTemplate.usage_count }}</span>
              </div>
            </el-col>
          </el-row>
          
          <el-row :gutter="20" class="detail-row">
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">创建者：</label>
                <span class="detail-value">{{ currentTemplate.created_by_username || '未知' }}</span>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">创建时间：</label>
                <span class="detail-value">{{ formatDate(currentTemplate.created_at) }}</span>
              </div>
            </el-col>
          </el-row>
          
          <div class="detail-item" v-if="currentTemplate.knowledge_names">
            <label class="detail-label">知识点：</label>
            <div class="detail-value">
              <el-tag
                v-for="(name, index) in currentTemplate.knowledge_names.split(',')"
                :key="index"
                size="small"
                type="info"
                style="margin-right: 5px; margin-bottom: 5px;"
              >
                {{ name }}
              </el-tag>
            </div>
          </div>
          
          <div class="detail-item" v-if="currentTemplate.remark">
            <label class="detail-label">备注：</label>
            <span class="detail-value">{{ currentTemplate.remark }}</span>
          </div>
        </div>
        
        <!-- 题目内容 -->
        <div class="detail-section">
          <h3 class="detail-section-title">
            <i class="el-icon-edit-outline"></i>
            题目内容
          </h3>
          <div class="template-content" v-html="currentTemplate.template_content"></div>
          <div class="content-summary">
            <el-tag size="small" type="info">包含 {{ currentTemplate.blank_count }} 个填空</el-tag>
          </div>
        </div>
        
        <!-- 参数规则 -->
        <div class="detail-section">
          <h3 class="detail-section-title">
            <i class="el-icon-s-operation"></i>
            参数规则 ({{ currentTemplate.parameter_rules.length }} 个参数)
          </h3>
          <el-table
            :data="currentTemplate.parameter_rules"
            border
            size="small"
            style="width: 100%"
          >
            <el-table-column prop="name" label="参数名" width="120" align="center" />
            <el-table-column label="取值范围" align="center">
              <template slot-scope="scope">
                {{ scope.row.min }} ~ {{ scope.row.max }}
              </template>
            </el-table-column>
            <el-table-column prop="step" label="步长" width="100" align="center" />
          </el-table>
        </div>
        
        <!-- 答案公式 -->
        <div class="detail-section">
          <h3 class="detail-section-title">
            <i class="el-icon-edit"></i>
            答案公式 ({{ currentTemplate.correct_answer_formula.length }} 个公式)
          </h3>
          <div class="formula-list">
            <div
              v-for="(formula, index) in currentTemplate.correct_answer_formula"
              :key="index"
              class="formula-item"
            >
              <div class="formula-index">填空 {{ index + 1 }}：</div>
              <div class="formula-content">
                <code>{{ formula }}</code>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div v-else class="empty-detail">
        <el-empty description="模板信息加载失败"></el-empty>
      </div>
      
      <span slot="footer" class="dialog-footer">
        <el-button @click="detailDialogVisible = false">关闭</el-button>
        <el-button
          type="primary"
          @click="handleEdit(currentTemplate)"
          v-if="currentTemplate"
        >
          编辑模板
        </el-button>
      </span>
    </el-dialog>
    
    <!-- 快速测评发布成功对话框 -->
    <el-dialog
      title="快速测评发布成功"
      :visible.sync="quickPublishDialogVisible"
      width="600px"
      :close-on-click-modal="false"
      class="quick-publish-dialog"
    >
      <div v-loading="quickPublishLoading">
        <el-result
          v-if="quickPublishSuccess"
          icon="success"
          title="发布成功！"
          sub-title="学生可使用以下接入码或扫描二维码加入答题"
        >
          <template slot="extra">
            <div class="quick-publish-result">
              <!-- 接入码显示 -->
              <div class="access-code-section">
                <h4>接入码</h4>
                <div class="access-code-display">
                  <span class="access-code-value">{{ currentQuickAssessment.access_code }}</span>
                  <el-button
                    type="text"
                    icon="el-icon-copy-document"
                    @click="copyAccessCode"
                    size="small"
                  >
                    复制
                  </el-button>
                </div>
                <p class="access-code-tip">学生可在学生端输入此6位数字接入码加入测评</p>
              </div>
              
              <!-- 二维码显示 -->
              <div class="qrcode-section">
                <h4>二维码加入</h4>
                <div class="qrcode-container" v-if="qrCodeUrl">
                  <img :src="qrCodeUrl" alt="加入二维码" class="qrcode-image" />
                </div>
                <div v-else class="qrcode-placeholder">
                  <i class="el-icon-picture-outline"></i>
                  <p>生成二维码中...</p>
                </div>
                <p class="qrcode-tip">学生扫码可直接进入答题页面</p>
              </div>
              
              <!-- 测评信息 -->
              <div class="assessment-info">
                <el-descriptions :column="1" size="small" border>
                  <el-descriptions-item label="测评标题">{{ currentQuickAssessment.title }}</el-descriptions-item>
                  <el-descriptions-item label="题目类型">随机参数填空题</el-descriptions-item>
                  <el-descriptions-item label="发布老师">{{ currentQuickAssessment.teacher_name }}</el-descriptions-item>
                  <el-descriptions-item label="创建时间">{{ formatDate(currentQuickAssessment.created_at) }}</el-descriptions-item>
                </el-descriptions>
              </div>
              
              <!-- 操作按钮 -->
              <div class="action-buttons">
                <el-button
                  type="primary"
                  icon="el-icon-data-analysis"
                  @click="viewQuickAssessmentStats"
                >
                  查看实时统计
                </el-button>
                <el-button
                  icon="el-icon-link"
                  @click="copyJoinUrl"
                >
                  复制加入链接
                </el-button>
                <el-button
                  @click="quickPublishDialogVisible = false"
                >
                  关闭
                </el-button>
              </div>
            </div>
          </template>
        </el-result>
        
        <el-result
          v-else
          icon="error"
          title="发布失败"
          :sub-title="quickPublishError"
        >
          <template slot="extra">
            <el-button type="primary" @click="quickPublishDialogVisible = false">关闭</el-button>
          </template>
        </el-result>
      </div>
    </el-dialog>
    
    <!-- 快速测评统计页面（路由跳转） -->
    <div v-if="quickAssessmentStatsVisible" class="quick-assessment-stats-page">
      <!-- 这里可以跳转到单独的路由页面，为了简化，这里用弹窗替代 -->
    </div>

    <!-- 导入模板对话框 -->
    <el-dialog
      title="导入随机参数题目"
      :visible.sync="importDialogVisible"
      width="620px"
      :close-on-click-modal="false"
      append-to-body
      @close="resetImportDialog"
    >
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="支持本系统「导出」功能生成的 .json 文件"
        description="导入时会自动校验题目内容、参数规则与答案公式；不存在的知识点会被自动忽略。"
        style="margin-bottom: 16px;"
      />

      <el-form label-width="110px" size="small">
        <el-form-item label="选择文件">
          <el-upload
            ref="importUpload"
            action=""
            :auto-upload="false"
            :limit="1"
            accept=".json,application/json"
            :on-change="handleImportFileChange"
            :on-remove="handleImportFileRemove"
            :file-list="importFileList"
          >
            <el-button size="small" icon="el-icon-folder-opened">选择 JSON 文件</el-button>
            <div slot="tip" class="el-upload__tip">
              仅支持 .json 文件，请选择由本系统导出的题目模板文件
            </div>
          </el-upload>
        </el-form-item>

        <el-form-item label="重名处理">
          <el-radio-group v-model="importMode">
            <el-radio label="skip">跳过（保留现有）</el-radio>
            <el-radio label="update">更新（覆盖同名）</el-radio>
            <el-radio label="create">始终新建</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="解析结果" v-if="importParseMessage">
          <div :class="importParseError ? 'import-parse-error' : 'import-parse-ok'">
            {{ importParseMessage }}
          </div>
          <ul v-if="importPreview.length" class="import-preview-list">
            <li v-for="(item, index) in importPreview" :key="index">
              {{ index + 1 }}. {{ item.title || '（未命名模板）' }}
              <span class="import-preview-meta">
                参数 {{ item.parameter_count }} 个 / 填空 {{ item.blank_count }} 处
              </span>
            </li>
          </ul>
        </el-form-item>
      </el-form>

      <div v-if="importResult" class="import-result">
        <el-alert
          :type="importResult.failed > 0 ? 'warning' : 'success'"
          :closable="false"
          :title="`导入完成：新建 ${importResult.created} 条，更新 ${importResult.updated} 条，跳过 ${importResult.skipped} 条，失败 ${importResult.failed} 条`"
        />
        <ul v-if="importResult.failedDetails && importResult.failedDetails.length" class="import-preview-list">
          <li v-for="(item, index) in importResult.failedDetails" :key="index">
            第 {{ item.index }} 条「{{ item.title || '未命名' }}」失败：{{ item.reason }}
          </li>
        </ul>
      </div>

      <span slot="footer" class="dialog-footer">
        <el-button @click="importDialogVisible = false">关闭</el-button>
        <el-button
          type="primary"
          icon="el-icon-upload2"
          :loading="importing"
          :disabled="importTemplates.length === 0"
          @click="confirmImport"
        >
          开始导入（{{ importTemplates.length }}）
        </el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import QRCode from 'qrcode'

export default {
  name: 'RandomQuestionList',
  
  data() {
    return {
      // 加载状态
      loading: false,
      detailLoading: false,
      quickPublishLoading: false,
      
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
        difficulty: null,
        createdBy: null,
        status: null
      },
      
      // 难度选项
      difficultyOptions: [
        { value: 1, label: '简单' },
        { value: 2, label: '较易' },
        { value: 3, label: '中等' },
        { value: 4, label: '较难' },
        { value: 5, label: '困难' }
      ],

      statusOptions: [
        { value: 'draft', label: '草稿' },
        { value: 'published', label: '已发布' },
      ],
      
      // 统计信息
      statistics: {
        total_count: 0,
        difficulty_counts: {},
        creator_counts: {}
      },
      
      // 详情对话框
      detailDialogVisible: false,
      currentTemplate: null,
      
      // 快速测评相关
      quickPublishDialogVisible: false,
      quickPublishSuccess: false,
      quickPublishError: '',
      currentQuickAssessment: null,
      qrCodeUrl: null,
      quickAssessmentStatsVisible: false,

      // 导入模板相关
      importDialogVisible: false,
      importing: false,
      exporting: false,
      importFileList: [],
      importTemplates: [],
      importPreview: [],
      importMode: 'skip',
      importParseMessage: '',
      importParseError: false,
      importResult: null
    };
  },
  
  computed: {
    // 统计卡片数据
    statCards() {
      return [
        {
          label: '模板总数',
          value: this.statistics.total_count,
          icon: 'el-icon-document-copy',
          color: '#409EFF'  // 保持蓝色不变
        },
        {
          label: '简单',
          value: this.statistics.difficulty_counts['简单'] || 0,
          icon: 'el-icon-sunny',
          color: '#52C41A'  // 亮绿色
        },
        {
          label: '较易',
          value: this.statistics.difficulty_counts['较易'] || 0,
          icon: 'el-icon-partly-cloudy',
          color: '#73D13D'  // 浅绿色
        },
        {
          label: '中等',
          value: this.statistics.difficulty_counts['中等'] || 0,
          icon: 'el-icon-cloudy',
          color: '#FAAD14'  // 黄色
        },
        {
          label: '较难',
          value: this.statistics.difficulty_counts['较难'] || 0,
          icon: 'el-icon-light-rain',
          color: '#FF7A45'  // 橙红色
        },
        {
          label: '困难',
          value: this.statistics.difficulty_counts['困难'] || 0,
          icon: 'el-icon-lightning',
          color: '#F5222D'  // 红色
        }
      ];
    }
  },
  
  mounted() {
    this.fetchTemplates();
    this.fetchStatistics();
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
    
    // 获取模板列表
    async fetchTemplates() {
      this.loading = true;
      
      try {
        const userId = this.getUserId();
        const params = {
          page: this.pagination.page,
          page_size: this.pagination.pageSize,
          keyword: this.searchForm.keyword || undefined,
          difficulty: this.searchForm.difficulty || undefined,
          status: this.searchForm.status || undefined,
          created_by_username: this.searchForm.createdBy || undefined
        };
        
        // 过滤掉undefined参数
        Object.keys(params).forEach(key => {
          if (params[key] === undefined) {
            delete params[key];
          }
        });
        
        const response = await this.$axios.get('/blank-random/list', {
          headers: {
            'X-User-ID': userId
          },
          params
        });
        
        console.log('获取模板列表响应:', response.data);
        
        // 处理新的响应格式
        if (response.data && typeof response.data === 'object' && 'data' in response.data) {
          // 新格式：{ data: [], total: 100, page: 1, page_size: 20 }
          this.tableData = response.data.data || [];
          this.pagination.total = response.data.total || 0;
          this.pagination.page = response.data.page || 1;
          this.pagination.pageSize = response.data.page_size || 20;
        } else if (Array.isArray(response.data)) {
          // 旧格式：直接返回数组
          this.tableData = response.data;
          this.pagination.total = response.headers['x-total-count'] || this.tableData.length;
        } else {
          // 其他情况
          this.tableData = [];
          this.pagination.total = 0;
        }
        
      } catch (error) {
        console.error('获取模板列表失败:', error);
        
        // 错误处理
        if (error.response) {
          if (error.response.status === 401) {
            this.$message.error('未授权，请重新登录');
            this.$router.push('/login');
            return;
          } else if (error.response.status === 403) {
            this.$message.error('没有权限访问此功能');
            return;
          } else if (error.response.data && error.response.data.detail) {
            this.$message.error(`获取失败: ${error.response.data.detail}`);
            return;
          }
        }
        
        this.$message.error('获取模板列表失败，请检查网络连接');
        this.tableData = [];
        this.pagination.total = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 获取统计信息
    async fetchStatistics() {
      try {
        const userId = this.getUserId();
        const response = await this.$axios.get('/blank-random/count', {
          headers: {
            'X-User-ID': userId
          }
        });
        
        this.statistics = response.data || {};
      } catch (error) {
        console.error('获取统计信息失败:', error);
      }
    },
    
    // 搜索处理
    handleSearch() {
      this.pagination.page = 1;
      this.fetchTemplates();
    },
    
    // 重置搜索
    handleReset() {
      this.searchForm = {
        keyword: '',
        difficulty: null,
        createdBy: null
      };
      this.pagination.page = 1;
      this.fetchTemplates();
    },
    
    // 分页大小变化
    handleSizeChange(size) {
      this.pagination.pageSize = size;
      this.pagination.page = 1;
      this.fetchTemplates();
    },
    
    // 页码变化
    handlePageChange(page) {
      this.pagination.page = page;
      this.fetchTemplates();
    },
    
    // 查看详情
    async handleView(row) {
      this.detailDialogVisible = true;
      this.detailLoading = true;
      this.currentTemplate = null;
      
      try {
        const userId = this.getUserId();
        const response = await this.$axios.get(`/blank-random/detail/${row.id}`, {
          headers: {
            'X-User-ID': userId
          }
        });
        
        this.currentTemplate = response.data;
      } catch (error) {
        console.error('获取模板详情失败:', error);
        this.$message.error('获取模板详情失败');
      } finally {
        this.detailLoading = false;
      }
    },
    
    // 编辑模板
    handleEdit(row) {
      this.$router.push({
        path: '/manage/edit-blank-random',
        query: { id: row.id }
      });
    },
    
    // 新建模板
    handleCreate() {
      this.$router.push('/manage/create-blank-random');
    },
    
    // 删除模板
    async handleDelete(id) {
      try {
        const userId = this.getUserId();
        
        await this.$axios.delete(`/blank-random/delete/${id}`, {
          headers: {
            'X-User-ID': userId
          }
        });
        
        this.$message.success('删除成功');
        this.fetchTemplates();
        this.fetchStatistics();
      } catch (error) {
        console.error('删除失败:', error);
        
        if (error.response) {
          const errorData = error.response.data;
          this.$message.error(`删除失败: ${errorData.detail || '未知错误'}`);
        } else {
          this.$message.error('删除失败，请检查网络连接');
        }
      }
    },
    
    // 导出数据（调用后端接口，导出包含参数规则与答案公式的完整模板）
    async exportData(scope = 'all') {
      this.exporting = true;

      try {
        const userId = this.getUserId();
        const params = {};

        if (scope === 'page') {
          // 仅导出当前页
          params.ids = this.tableData.map(item => item.id).join(',');
        } else {
          // 导出符合当前筛选条件的全部模板
          if (this.searchForm.keyword) params.keyword = this.searchForm.keyword;
          if (this.searchForm.difficulty) params.difficulty = this.searchForm.difficulty;
          if (this.searchForm.status) params.status = this.searchForm.status;
        }

        const response = await this.$axios.get('/blank-random/export', {
          headers: {
            'X-User-ID': userId
          },
          params,
          // 导出接口返回 JSON 文件，这里用 text 接收以便做错误提示
          responseType: 'text'
        });

        let payload = response.data;
        if (typeof payload === 'string') {
          try {
            payload = JSON.parse(payload);
          } catch (e) {
            payload = null;
          }
        }

        // 后端异常时会返回 { detail: '...' }
        if (payload && payload.detail && !payload.templates) {
          throw new Error(payload.detail);
        }
        if (!payload || !Array.isArray(payload.templates)) {
          throw new Error('导出内容格式不正确');
        }

        const dataStr = JSON.stringify(payload, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);

        const linkElement = document.createElement('a');
        linkElement.href = url;
        linkElement.setAttribute('download', this.resolveExportFilename(response.headers));
        document.body.appendChild(linkElement);
        linkElement.click();
        document.body.removeChild(linkElement);
        window.URL.revokeObjectURL(url);

        this.$message.success(`已导出 ${payload.count} 道题目`);
      } catch (error) {
        console.error('导出失败:', error);
        const detail = error.response?.data?.detail || error.message;
        this.$message.error(`导出失败：${detail || '请稍后重试'}`);
      } finally {
        this.exporting = false;
      }
    },

    // 导出菜单命令
    handleExportCommand(command) {
      this.exportData(command === 'page' ? 'page' : 'all');
    },

    // 解析下载文件名
    resolveExportFilename(headers = {}) {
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
      if (normalMatch) return normalMatch[1];
      return `随机参数题目模板_${this.formatDate(new Date(), 'filename')}.json`;
    },

    // ========== 导入模板 ==========

    openImportDialog() {
      this.importDialogVisible = true;
      this.resetImportState();
    },

    resetImportState() {
      this.importFileList = [];
      this.importTemplates = [];
      this.importPreview = [];
      this.importResult = null;
      this.importParseMessage = '';
      this.importParseError = false;
      if (this.$refs.importUpload) {
        this.$refs.importUpload.clearFiles();
      }
    },

    resetImportDialog() {
      this.resetImportState();
    },

    // 选择文件后解析
    handleImportFileChange(file) {
      this.importResult = null;
      const raw = file && file.raw;
      if (!raw) return;

      if (raw.size > 10 * 1024 * 1024) {
        this.importParseError = true;
        this.importParseMessage = '文件过大（超过 10MB）';
        this.importTemplates = [];
        this.importPreview = [];
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          let list = null;

          if (Array.isArray(parsed)) {
            list = parsed;
          } else if (parsed && Array.isArray(parsed.templates)) {
            list = parsed.templates;
          }

          if (!list) {
            throw new Error('文件中没有找到题目列表（templates）');
          }

          this.importTemplates = list;
          this.importPreview = list.slice(0, 8).map(item => ({
            title: item && item.title,
            parameter_count: Array.isArray(item && item.parameter_rules) ? item.parameter_rules.length : 0,
            blank_count: item && item.template_content
              ? (item.template_content.match(/_{6}/g) || []).length
              : 0
          }));
          this.importParseError = false;
          this.importParseMessage = `解析成功，共 ${list.length} 道题目${this.importPreview.length < list.length ? '（下方仅预览前 8 条）' : ''}`;
        } catch (err) {
          console.error('解析导入文件失败:', err);
          this.importTemplates = [];
          this.importPreview = [];
          this.importParseError = true;
          this.importParseMessage = `文件解析失败：${err.message}`;
        }
      };
      reader.onerror = () => {
        this.importParseError = true;
        this.importParseMessage = '文件读取失败，请重试';
      };
      reader.readAsText(raw, 'utf-8');
    },

    handleImportFileRemove() {
      this.importTemplates = [];
      this.importPreview = [];
      this.importParseMessage = '';
      this.importParseError = false;
      this.importResult = null;
    },

    // 确认导入
    async confirmImport() {
      if (this.importTemplates.length === 0) return;

      this.importing = true;
      this.importResult = null;

      try {
        const userId = this.getUserId();
        const response = await this.$axios.post('/blank-random/import', {
          templates: this.importTemplates,
          duplicate_mode: this.importMode
        }, {
          headers: {
            'X-User-ID': userId
          }
        });

        const data = response.data || {};
        if (data.success === false) {
          throw new Error(data.message || '导入失败');
        }

        this.importResult = {
          created: data.created || 0,
          updated: data.updated || 0,
          skipped: data.skipped || 0,
          failed: data.failed || 0,
          failedDetails: (data.details || []).filter(item => item.result === 'failed')
        };

        this.$message.success(data.message || '导入完成');

        // 刷新列表与统计
        this.fetchTemplates();
        this.fetchStatistics();
      } catch (error) {
        console.error('导入失败:', error);
        const detail = error.response?.data?.message || error.response?.data?.detail || error.message;
        this.$message.error(`导入失败：${detail || '请稍后重试'}`);
      } finally {
        this.importing = false;
      }
    },
    
    // 获取内容预览
    getContentPreview(content) {
      if (!content) return '';
      
      // 去除HTML标签
      const text = content.replace(/<[^>]+>/g, '');
      
      // 截取前50个字符
      if (text.length > 50) {
        return text.substring(0, 50) + '...';
      }
      
      return text;
    },
    
    // 获取难度标签类型
    getDifficultyTagType(difficulty) {
      const typeMap = {
        1: 'success', // 简单
        2: 'info',    // 较易
        3: '',        // 中等
        4: 'warning', // 较难
        5: 'danger'   // 困难
      };
      
      return typeMap[difficulty] || '';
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
        case 'filename':
          return `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
        case 'full':
        default:
          return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      }
    },
    
    // 获取头像URL
    getAvatarUrl(user) {
      if (user.created_by_head_img){
        return user.created_by_head_img
      }
      // 使用DiceBear头像服务
      return `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.created_by || 'user'}`;
    },
    
    // ========== 快速测评相关方法 ==========
    
    // 快速发布题目
    async handleQuickPublish(row) {
      // 设置加载状态
      this.$set(row, 'publishLoading', true);
      
      try {
        const userId = this.getUserId();
        
        // 1. 创建快速测评
        const createResponse = await this.$axios.post('/quick-assessment/create', {
          template_type: 2,  // 2表示随机参数题
          template_id: row.id,
          title: `${row.title} - 快速测评`
        }, {
          headers: {
            'X-User-ID': userId
          }
        });
        
        if (createResponse.data && createResponse.data.id) {
          this.currentQuickAssessment = createResponse.data;
          this.quickPublishSuccess = true;
          this.quickPublishError = '';
          const baseUrl = window.location.origin;
          const join_url = `${baseUrl}/quick-exam-show?code=${this.currentQuickAssessment.access_code}`;
          this.currentQuickAssessment.join_url = join_url;
          await this.generateQRCode(join_url);
          this.quickPublishDialogVisible = true;
          this.$message.success('快速测评发布成功！学生可以通过接入码加入答题');
          
        } else {
          throw new Error('创建快速测评失败，未返回有效数据');
        }
        
      } catch (error) {
        console.error('快速发布失败:', error);
        
        let errorMessage = '发布失败，请重试';
        if (error.response) {
          if (error.response.status === 403) {
            errorMessage = '权限不足，无法创建快速测评';
          } else if (error.response.data && error.response.data.message) {
            errorMessage = `发布失败: ${error.response.data.message}`;
          }
        }
        
        this.quickPublishSuccess = false;
        this.quickPublishError = errorMessage;
        this.quickPublishDialogVisible = true;
        this.$message.error(errorMessage);
        
      } finally {
        this.$set(row, 'publishLoading', false);
      }
    },
    
    // 生成二维码
    async generateQRCode(url) {
      try {
        this.qrCodeUrl = await QRCode.toDataURL(url, {
          width: 200,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#ffffff'
          }
        });
      } catch (error) {
        console.error('生成二维码失败:', error);
        this.qrCodeUrl = null;
      }
    },
    
    // 复制接入码
    copyAccessCode() {
      if (this.currentQuickAssessment && this.currentQuickAssessment.access_code) {
        navigator.clipboard.writeText(this.currentQuickAssessment.access_code)
          .then(() => {
            this.$message.success('接入码已复制到剪贴板');
          })
          .catch(err => {
            console.error('复制失败:', err);
            this.$message.error('复制失败，请手动复制');
          });
      }
    },
    
    // 复制加入链接
    copyJoinUrl() {
      if (this.currentQuickAssessment && this.currentQuickAssessment.join_url) {
        navigator.clipboard.writeText(this.currentQuickAssessment.join_url)
          .then(() => {
            this.$message.success('加入链接已复制到剪贴板');
          })
          .catch(err => {
            console.error('复制失败:', err);
            this.$message.error('复制失败，请手动复制');
          });
      } else {
        this.$message.warning('暂无加入链接');
      }
    },
    
    // 查看实时统计
    viewQuickAssessmentStats() {
      if (this.currentQuickAssessment && this.currentQuickAssessment.id) {
        // 跳转到快速测评统计页面
        this.$router.push({
          path: '/manage/quick-assessment-list',
          query: { id: this.currentQuickAssessment.id }
        });
        this.quickPublishDialogVisible = false;
      } else {
        this.$message.error('无法查看统计，测评ID不存在');
      }
    },
    
    // 查看已发布的测评列表
    handleOpenQuickAssessmentList() {
      this.$router.push('/manage/quick-assessment-list');
    },
    
    // 关闭快速测评对话框时的清理
    closeQuickPublishDialog() {
      this.quickPublishDialogVisible = false;
      this.currentQuickAssessment = null;
      this.qrCodeUrl = null;
    }
  }
};
</script>

<style lang="scss" scoped>
.random-question-container {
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
      
      .create-btn {
        background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
        border: none;
        box-shadow: 0 2px 6px rgba(64, 158, 255, 0.3);
        
        &:hover {
          background: linear-gradient(135deg, #66b1ff 0%, #409EFF 100%);
          box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4);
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
        background: rgba(230, 162, 60, 0.1);
      }
      
      &.stat-card-3 .stat-icon {
        background: rgba(245, 108, 108, 0.1);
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
      
      .question-table {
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
          
          .content-preview {
            font-size: 12px;
            color: #909399;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
        }
        
        .count-info {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          
          .count-item {
            display: flex;
            align-items: center;
            gap: 2px;
            color: #606266;
            font-size: 13px;
            
            i {
              font-size: 12px;
            }
          }
          
          .count-divider {
            color: #c0c4cc;
            margin: 0 2px;
          }
        }
        
        .knowledge-tag {
          margin-right: 5px;
          margin-bottom: 5px;
        }
        
        .empty-text {
          color: #c0c4cc;
          font-style: italic;
        }
        
        .creator-info {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          
          .creator-avatar {
            background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
            color: white;
            font-weight: bold;
          }
          
          .creator-name {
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
  
  .detail-dialog {
    .detail-section {
      margin-bottom: 24px;
      padding-bottom: 20px;
      border-bottom: 1px solid #e4e7ed;
      
      &:last-child {
        border-bottom: none;
        margin-bottom: 0;
        padding-bottom: 0;
      }
      
      .detail-section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0 0 16px 0;
        color: #303133;
        font-size: 16px;
        font-weight: 600;
        
        i {
          color: #409EFF;
        }
      }
      
      .detail-row {
        margin-bottom: 12px;
        
        &:last-child {
          margin-bottom: 0;
        }
      }
      
      .detail-item {
        margin-bottom: 12px;
        display: flex;
        
        &:last-child {
          margin-bottom: 0;
        }
        
        .detail-label {
          min-width: 80px;
          color: #606266;
          font-weight: 500;
        }
        
        .detail-value {
          color: #303133;
          flex: 1;
        }
      }
      
      .template-content {
        background: #f5f7fa;
        padding: 16px;
        border-radius: 6px;
        border: 1px solid #e4e7ed;
        margin-bottom: 12px;
        line-height: 1.6;
        color: #303133;
        
        ::v-deep span {
          color: #303133 !important;
        }
      }
      
      .content-summary {
        display: flex;
        justify-content: flex-end;
      }
      
      .formula-list {
        .formula-item {
          display: flex;
          margin-bottom: 12px;
          padding: 12px;
          background: #f5f7fa;
          border-radius: 6px;
          border: 1px solid #e4e7ed;
          
          &:last-child {
            margin-bottom: 0;
          }
          
          .formula-index {
            min-width: 80px;
            color: #409EFF;
            font-weight: 500;
          }
          
          .formula-content {
            flex: 1;
            font-family: 'Courier New', monospace;
            
            code {
              background: #ffffff;
              padding: 4px 8px;
              border-radius: 4px;
              border: 1px solid #dcdfe6;
              color: #e6a23c;
              font-size: 14px;
            }
          }
        }
      }
    }
    
    .empty-detail {
      padding: 40px 0;
    }
  }
  
  .quick-publish-dialog {
    .quick-publish-result {
      .access-code-section {
        margin-bottom: 24px;
        text-align: center;
        
        h4 {
          margin: 0 0 12px 0;
          color: #303133;
          font-size: 16px;
        }
        
        .access-code-display {
          display: inline-flex;
          align-items: center;
          background: #f5f7fa;
          padding: 12px 20px;
          border-radius: 8px;
          border: 1px solid #e4e7ed;
          margin-bottom: 8px;
          
          .access-code-value {
            font-size: 28px;
            font-weight: bold;
            color: #409EFF;
            letter-spacing: 2px;
            margin-right: 12px;
            font-family: 'Courier New', monospace;
          }
        }
        
        .access-code-tip {
          margin: 0;
          color: #909399;
          font-size: 12px;
        }
      }
      
      .qrcode-section {
        margin-bottom: 24px;
        text-align: center;
        
        h4 {
          margin: 0 0 12px 0;
          color: #303133;
          font-size: 16px;
        }
        
        .qrcode-container {
          display: inline-block;
          padding: 12px;
          background: white;
          border-radius: 8px;
          border: 1px solid #e4e7ed;
          margin-bottom: 8px;
          
          .qrcode-image {
            width: 200px;
            height: 200px;
            object-fit: contain;
          }
        }
        
        .qrcode-placeholder {
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 200px;
          height: 200px;
          background: #f5f7fa;
          border-radius: 8px;
          border: 1px dashed #dcdfe6;
          color: #909399;
          
          i {
            font-size: 40px;
            margin-bottom: 8px;
          }
        }
        
        .qrcode-tip {
          margin: 0;
          color: #909399;
          font-size: 12px;
        }
      }
      
      .assessment-info {
        margin-bottom: 24px;
        
        ::v-deep .el-descriptions__label {
          width: 100px;
        }
      }
      
      .action-buttons {
        display: flex;
        justify-content: center;
        gap: 12px;
        flex-wrap: wrap;
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .random-question-container {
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
    
    .question-table {
      ::v-deep .el-table__header-wrapper,
      ::v-deep .el-table__body-wrapper {
        overflow-x: auto;
      }
      
      ::v-deep .el-table__body-wrapper {
        min-height: 300px;
      }
    }
    
    .quick-publish-dialog {
      .quick-publish-result {
        .action-buttons {
          flex-direction: column;
          align-items: stretch;
          
          .el-button {
            width: 100%;
            margin-bottom: 8px;
          }
        }
      }
    }
  }
}

/* 导入模板弹窗 */
.import-parse-ok {
  color: #67c23a;
  font-size: 13px;
  line-height: 22px;
}

.import-parse-error {
  color: #f56c6c;
  font-size: 13px;
  line-height: 22px;
}

.import-preview-list {
  margin: 8px 0 0;
  padding-left: 18px;
  max-height: 180px;
  overflow-y: auto;
  color: #606266;
  font-size: 12px;
  line-height: 22px;

  li {
    word-break: break-all;
  }

  .import-preview-meta {
    color: #909399;
    margin-left: 6px;
  }
}

.import-result {
  margin-top: 6px;

  ul {
    margin-top: 8px;
  }
}
</style>