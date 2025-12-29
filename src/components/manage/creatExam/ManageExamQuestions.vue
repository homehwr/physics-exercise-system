<template>
  <div class="manage-questions-container">
    <!-- 试卷信息头部 -->
    <el-card class="exam-header-card">
      <div class="exam-header">
        <div class="exam-info">
          <h2>{{ examInfo.title }}</h2>
          <div class="exam-meta">
            <span class="meta-item">
              <i class="el-icon-document"></i>
              状态：<el-tag :type="statusType">{{ examInfo.status_display }}</el-tag>
            </span>
            <span class="meta-item">
              <i class="el-icon-time"></i>
              时长：{{ examInfo.time_limit || 0 }}分钟
            </span>
            <span class="meta-item">
              <i class="el-icon-edit-outline"></i>
              题目数：{{ questions.length }} 题
            </span>
            <span class="meta-item">
              <i class="el-icon-star-off"></i>
              总分：{{ examInfo.total_score || 0 }} 分
            </span>
          </div>
        </div>
        <div class="exam-actions">
          <el-button @click="goBack" icon="el-icon-back">返回</el-button>
          <el-button 
            type="primary" 
            @click="showAddDialog" 
            icon="el-icon-plus"
            :disabled="examInfo.status === 1"
          >
            添加题目
          </el-button>
          <el-button 
            type="success" 
            @click="handlePublish" 
            icon="el-icon-s-promotion"
            v-if="examInfo.status === 0"
            :disabled="questions.length === 0"
          >
            发布试卷
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 题目列表 -->
    <el-card class="questions-card" v-if="questions.length > 0">
      <div slot="header" class="clearfix">
        <span>题目列表 ({{ questions.length }} 题)</span>
        <el-button 
          type="text" 
          @click="handleReorder" 
          icon="el-icon-sort"
          style="float: right;"
          :disabled="examInfo.status === 1"
        >
          重新排序
        </el-button>
      </div>

      <draggable v-model="questions" @end="onDragEnd" handle=".drag-handle" :disabled="examInfo.status === 1">
        <transition-group>
          <div 
            v-for="(question, index) in questions" 
            :key="question.id || index"
            class="question-item"
          >
            <div class="question-header">
              <div class="question-title">
                <i class="el-icon-rank drag-handle" v-if="examInfo.status !== 1"></i>
                <span class="order-badge">第 {{ question.order || (index + 1) }} 题</span>
                <span class="score-badge">{{ question.score || 0 }} 分</span>
                <el-tag 
                  size="small" 
                  :type="question.question_type === 1 ? 'primary' : 'warning'"
                >
                  {{ question.question_type_display || (question.question_type === 1 ? '常规题' : '随机题') }}
                </el-tag>
                <span v-if="question.parameters && Object.keys(question.parameters).length > 0" class="params-badge">
                  <i class="el-icon-set-up"></i> 已固定参数
                </span>
              </div>
              <div class="question-actions">
                <el-tooltip content="删除" placement="top">
                  <el-button 
                    type="text" 
                    icon="el-icon-delete" 
                    @click="handleDeleteQuestion(question)"
                    :disabled="examInfo.status === 1"
                  ></el-button>
                </el-tooltip>
              </div>
            </div>

            <div class="question-content">
              <div class="question-preview">
                <div v-if="question.question_type === 1" v-html="formatContent(question.template_info?.content || '无内容')"></div>
                <div v-else>
                  <div v-html="formatTemplateContent(question.template_info?.template_content || '无内容', question.parameters)"></div>
                  <div v-if="question.parameters && Object.keys(question.parameters).length > 0" class="parameters-panel">
                    <el-tag 
                      v-for="(value, key) in question.parameters" 
                      :key="key"
                      size="small"
                      type="info"
                      class="parameter-tag"
                    >
                      {{ key }}: {{ value }}
                    </el-tag>
                  </div>
                </div>
              </div>
              
              <div class="question-meta">
                <span class="meta-item">
                  <i class="el-icon-collection-tag"></i>
                  知识点：{{ getKnowledgePoints(question) || '无' }}
                </span>
                <span class="meta-item">
                  <i class="el-icon-s-operation"></i>
                  难度：{{ getDifficulty(question) || '未知' }}
                </span>
              </div>
            </div>
          </div>
        </transition-group>
      </draggable>
    </el-card>

    <!-- 空状态 -->
    <el-card v-else class="empty-card">
      <el-empty description="暂无题目">
        <el-button 
          type="primary" 
          @click="showAddDialog"
          icon="el-icon-plus"
        >
          添加第一道题
        </el-button>
      </el-empty>
    </el-card>

    <!-- 添加题目对话框 -->
    <el-dialog
      :title="dialogTitle"
      :visible.sync="dialogVisible"
      width="90%"
      :close-on-click-modal="false"
      @closed="handleDialogClosed"
    >
      <div class="dialog-content">
        <!-- 题目类型选择 -->
        <div class="question-type-selector">
          <el-radio-group v-model="questionType" @change="onQuestionTypeChange">
            <el-radio :label="1" border>常规填空题</el-radio>
            <el-radio :label="2" border>随机参数填空题</el-radio>
          </el-radio-group>
        </div>

        <!-- 题库搜索 -->
        <div class="question-search">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索题目标题、内容..."
            prefix-icon="el-icon-search"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            style="width: 250px; margin-right: 20px;"
          />
          
          <!-- 知识点搜索 -->
          <el-input
            v-model="searchKnowledge"
            placeholder="搜索知识点..."
            prefix-icon="el-icon-collection-tag"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            style="width: 250px; margin-right: 20px;"
          />
          
          <el-select
            v-model="searchDifficulty"
            placeholder="选择难度"
            clearable
            @change="handleSearch"
            style="width: 120px; margin-right: 20px;"
          >
            <el-option
              v-for="item in difficultyOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
          
          <el-button type="primary" @click="handleSearch" icon="el-icon-search">搜索</el-button>
          
          <!-- 知识点标签筛选 -->
        <div v-if="availableKnowledgeTags.length > 0" class="knowledge-tags-filter">
            <div class="knowledge-tags-title">
                <i class="el-icon-collection-tag"></i>
                知识点筛选：
            </div>
            <div class="knowledge-tags-container">
                <el-button 
                v-for="tag in availableKnowledgeTags" 
                :key="tag"
                :type="isKnowledgeTagSelected(tag) ? 'primary' : ''"
                :class="{'is-active': isKnowledgeTagSelected(tag)}"
                size="mini"
                @click="toggleKnowledgeTag(tag)"
                class="knowledge-tag-btn"
                >
                {{ tag }}
                </el-button>
                
                <!-- 清除选中按钮 -->
                <el-button 
                v-if="selectedKnowledgeTags.length > 0"
                type="text"
                size="mini"
                @click="clearAllKnowledgeTags"
                style="color: #f56c6c;"
                >
                <i class="el-icon-close"></i> 清除
                </el-button>
            </div>
            
            <div v-if="selectedKnowledgeTags.length > 0" class="knowledge-tags-info">
                已选择 <span class="selected-count">{{ selectedKnowledgeTags.length }}</span> 个知识点：
                <span v-for="tag in selectedKnowledgeTags" :key="tag" class="selected-tag">
                {{ tag }}
                <span v-if="selectedKnowledgeTags.indexOf(tag) < selectedKnowledgeTags.length - 1">, </span>
                </span>
            </div>
            </div>
        </div>

        <!-- 题目列表 -->
        <div class="question-list-container">
          <el-table
            :data="questionTemplates"
            v-loading="loading"
            element-loading-text="加载中..."
            style="width: 100%"
            height="400"
            @selection-change="handleSelectionChange"
            :row-key="row => row.id"
          >
            <el-table-column type="selection" width="55"></el-table-column>
            <el-table-column label="题目" min-width="300">
              <template slot-scope="scope">
                <div class="template-title">
                  {{ scope.row.title || `题目模板-${scope.row.id}` }}
                </div>
                <div class="template-preview">
                  <div v-if="questionType === 1" v-html="formatContent(scope.row.content)"></div>
                  <div v-else v-html="formatContent(scope.row.template_content)"></div>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="difficulty_display" label="难度" width="100" align="center">
              <template slot-scope="scope">
                <el-tag 
                  size="small" 
                  :type="getDifficultyType(scope.row.difficulty)"
                >
                  {{ scope.row.difficulty_display }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="知识点" min-width="150">
              <template slot-scope="scope">
                <div class="knowledge-tags">
                  <el-tag
                    v-for="(knowledge, idx) in getKnowledgeList(scope.row.knowledge_names)"
                    :key="idx"
                    size="mini"
                    type="info"
                    style="margin: 2px;"
                  >
                    {{ knowledge }}
                  </el-tag>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="填空数" width="100" align="center">
              <template slot-scope="scope">
                <el-tag size="small">{{ scope.row.blank_count || 0 }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="设置分数" width="150" align="center">
              <template slot-scope="scope">
                <el-input-number
                  v-model="scope.row.score"
                  :min="0.5"
                  :step="0.5"
                  :precision="1"
                  size="small"
                  controls-position="right"
                  style="width: 100px"
                  @change="updateSelectionScore(scope.row)"
                ></el-input-number>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150" align="center">
              <template slot-scope="scope">
                <el-button 
                  type="text" 
                  @click="handlePreview(scope.row)"
                  icon="el-icon-view"
                >
                  预览
                </el-button>
                <el-button 
                  type="text" 
                  @click="handleAddSingle(scope.row)"
                  icon="el-icon-plus"
                >
                  添加
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 批量设置 -->
        <div v-if="multipleSelection.length > 0" class="batch-settings">
          <!-- <h4>批量设置 (已选择 {{ multipleSelection.length }} 题)</h4> -->
          <!-- <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item label="统一设置每题分值">
                <el-input
                  v-model="batchSettings.score"
                  :min="0.5"
                  :step="0.5"
                  :precision="1"
                  controls-position="right"
                  style="width: 100%"
                  @change="applyBatchScore"
                />
              </el-form-item>
              <el-button 
                type="primary" 
                size="small" 
                @click="applyBatchScore"
                icon="el-icon-edit"
              >
                应用到选中题目
              </el-button>
            </el-col>
            <el-col :span="8" v-if="questionType === 2">
              <el-form-item label="固定参数">
                <el-switch
                  v-model="batchSettings.fixedParams"
                  active-text="固定参数"
                  inactive-text="随机参数"
                />
              </el-form-item>
            </el-col>
            <el-col :span="8" v-if="questionType === 2 && batchSettings.fixedParams">
              <el-button type="primary" @click="showParamsDialog = true" size="small">
                设置参数值
              </el-button>
            </el-col>
          </el-row> -->
          
          <!-- 已选中题目分数统计 -->
          <div class="selected-questions-stats" v-if="multipleSelection.length > 0">
            <h5>已选中题目分数：</h5>
            <div class="stats-list">
              <div 
                v-for="(item, index) in multipleSelection" 
                :key="item.id"
                class="stat-item"
              >
                <span class="stat-title">{{ index + 1 }}. {{ item.title || `题目模板-${item.id}` }}</span>
                <span class="stat-score">{{ item.score || batchSettings.score }} 分</span>
              </div>
            </div>
            <div class="stats-total">
              总分数：{{ calculateSelectedQuestionsTotal() }} 分
            </div>
          </div>
        </div>
      </div>

      <div slot="footer" class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button 
          type="primary" 
          @click="handleAddMultiple"
          :disabled="multipleSelection.length === 0"
          :loading="addingQuestions"
        >
          批量添加 ({{ multipleSelection.length }} 题)
        </el-button>
      </div>
    </el-dialog>

    <!-- 题目预览对话框 -->
    <el-dialog
      title="题目预览"
      :visible.sync="previewDialogVisible"
      width="60%"
    >
      <div v-if="currentPreview">
        <h3>{{ currentPreview.title || `题目模板-${currentPreview.id}` }}</h3>
        <div class="preview-content" v-if="questionType === 1">
          <div v-html="formatContent(currentPreview.content)"></div>
          <div class="preview-answer">
            <strong>正确答案：</strong>
            <span v-for="(answer, index) in (currentPreview.correct_answer || [])" :key="index">
              {{ answer }}
              <span v-if="index < (currentPreview.correct_answer || []).length - 1">, </span>
            </span>
          </div>
        </div>
        <div v-else>
          <div v-html="formatContent(currentPreview.template_content)"></div>
          <div class="preview-parameters" v-if="currentPreview.parameter_rules">
            <h4>参数规则：</h4>
            <el-table :data="currentPreview.parameter_rules" size="small">
              <el-table-column prop="name" label="参数名"></el-table-column>
              <el-table-column prop="min" label="最小值"></el-table-column>
              <el-table-column prop="max" label="最大值"></el-table-column>
              <el-table-column prop="step" label="步长"></el-table-column>
            </el-table>
          </div>
        </div>
        
        <!-- 预览时的分数设置 -->
        <div class="preview-score-setting" style="margin-top: 20px;">
          <el-form :inline="true">
            <el-form-item label="设置题目分数：">
              <el-input-number
                v-model="currentPreview.score"
                :min="0.5"
                :step="0.5"
                :precision="1"
                controls-position="right"
              ></el-input-number>
            </el-form-item>
          </el-form>
        </div>
      </div>
      <div slot="footer">
        <el-button @click="previewDialogVisible = false">关闭</el-button>
        <el-button type="primary" @click="handleAddSingle(currentPreview)">
          添加此题
        </el-button>
      </div>
    </el-dialog>

    <!-- 参数设置对话框 -->
    <el-dialog
      title="设置参数值"
      :visible.sync="showParamsDialog"
      width="400px"
      v-if="selectedTemplate"
    >
      <el-form label-width="100px">
        <el-form-item
          v-for="rule in selectedTemplate.parameter_rules || []"
          :key="rule.name"
          :label="rule.name"
        >
          <el-input-number
            v-model="parameters[rule.name]"
            :min="rule.min"
            :max="rule.max"
            :step="rule.step || 1
            controls-position="right"
            style="width: 200px"
          />
          <span class="param-range">范围: {{ rule.min }} ~ {{ rule.max }}</span>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="showParamsDialog = false">取消</el-button>
        <el-button type="primary" @click="saveParameters">确定</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import draggable from 'vuedraggable'
import { 
  getExamDetail, 
  getExamQuestions, 
  addQuestionToExam, 
  deleteExamQuestion,
  reorderQuestions,
  publishExam
} from '@/api/exam'
import { 
  getRegularQuestions, 
  getRandomQuestions 
} from '@/api/exam'

export default {
  name: 'ManageExamQuestions',
  components: {
    draggable
  },
  props: {
    examId: {
      type: [String, Number],
      required: true
    }
  },
  data() {
    return {
      // 试卷信息
      examInfo: {
        title: '',
        status: 0,
        status_display: '',
        time_limit: 0,
        total_score: 0
      },
      questions: [],
      
      // 加载状态
      loading: false,
      addingQuestions: false,
      
      // 对话框
      dialogVisible: false,
      dialogTitle: '添加题目',
      previewDialogVisible: false,
      showParamsDialog: false,
      
      // 题目类型
      questionType: 1,
      
      // 搜索
      searchKeyword: '',
      searchKnowledge: '',  // 新增：知识点搜索
      searchDifficulty: '',
      difficultyOptions: [
        { label: '简单', value: 1 },
        { label: '较易', value: 2 },
        { label: '中等', value: 3 },
        { label: '较难', value: 4 },
        { label: '困难', value: 5 }
      ],
      
      // 知识点标签
      selectedKnowledgeTags: [],  // 已选中的知识点标签
      
      // 题目模板
      questionTemplates: [],
      multipleSelection: [],
      currentPreview: null,
      selectedTemplate: null,
      
      // 批量设置
      batchSettings: {
        score: 5,
        fixedParams: false
      },
      
      // 参数设置
      parameters: {},
      
      // 保存选中的模板用于参数设置
      templatesForParams: []
    }
  },
  computed: {
    statusType() {
      const statusMap = {
        0: 'info',
        1: 'success',
        2: 'warning'
      }
      return statusMap[this.examInfo.status] || 'info'
    },
    
    // 获取当前用户
    currentUser() {
      return this.$store.state.User || {}
    },
    
    // 可用的知识点标签
    availableKnowledgeTags() {
      const tags = new Set()
      
      // 从当前显示的题目模板中提取知识点
      this.questionTemplates.forEach(template => {
        if (template.knowledge_names) {
          const knowledgeList = this.getKnowledgeList(template.knowledge_names)
          knowledgeList.forEach(tag => {
            if (tag) {
              tags.add(tag)
            }
          })
        }
      })
      
      return Array.from(tags).sort()
    }
  },
  created() {
    this.loadExamData()
    this.loadQuestions()
  },
  methods: {
    // 显示添加题目对话框
    showAddDialog() {
      this.dialogVisible = true
      this.loadQuestionTemplates()
    },
    
    // 加载试卷信息
    async loadExamData() {
      try {
        const response = await getExamDetail(this.examId)
        console.log('试卷详情:', response)
        if (response.success) {
          this.examInfo = response.data || {}
        } else {
          this.$message.error(response.message || '加载失败')
        }
      } catch (error) {
        console.error('加载试卷信息失败:', error)
        this.$message.error('加载试卷信息失败')
      }
    },
    
    // 加载题目列表
    async loadQuestions() {
      try {
        const response = await getExamQuestions(this.examId)
        console.log('试卷题目列表:', response)
        if (response.success) {
          this.questions = response.data || []
        } else {
          this.$message.error(response.message || '加载失败')
        }
      } catch (error) {
        console.error('加载题目列表失败:', error)
        this.$message.error('加载题目列表失败')
      }
    },
    
    // 加载题目模板
    async loadQuestionTemplates() {
      this.loading = true
      try {
        const params = {
          keyword: this.searchKeyword,
          difficulty: this.searchDifficulty,
          knowledge: this.searchKnowledge
        }
        
        let response
        if (this.questionType === 1) {
          response = await getRegularQuestions(params)
        } else {
          response = await getRandomQuestions(params)
        }
        
        console.log('题目模板:', response)
        
        if (response.success) {
          // 初始化每个题目的分数为默认值
          this.questionTemplates = response.data.map(item => ({
            ...item,
            score: this.batchSettings.score, // 设置默认分数
            difficulty_display: this.getDifficultyLabel(item.difficulty),
            blank_count: this.countBlanks(item.content || item.template_content)
          }))
        } else {
          this.questionTemplates = []
          this.$message.warning(response.message || '未找到题目')
        }
      } catch (error) {
        console.error('加载题目模板失败:', error)
        this.$message.error('加载题目模板失败')
        this.questionTemplates = []
      } finally {
        this.loading = false
      }
    },
    
    // 返回
    goBack() {
      this.$router.go(-1)
    },
    
    // 发布试卷
    async handlePublish() {
      try {
        await this.$confirm('确定要发布试卷吗？发布后不可修改题目。', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const response = await publishExam(this.examId)
        if (response.success) {
          this.$message.success('试卷发布成功')
          this.loadExamData()
        } else {
          this.$message.error(response.message || '发布失败')
        }
      } catch (error) {
        console.error('发布失败:', error)
        if (error !== 'cancel') {
          this.$message.error('发布失败')
        }
      }
    },
    
    // 处理拖拽结束
    async onDragEnd() {
      try {
        const questionIds = this.questions.map(q => q.id)
        const response = await reorderQuestions(this.examId, questionIds)
        if (response.success) {
          this.$message.success('题目顺序已更新')
        } else {
          this.$message.error(response.message || '更新失败')
        }
      } catch (error) {
        console.error('更新顺序失败:', error)
        this.$message.error('更新顺序失败')
      }
    },
    
    // 手动重新排序
    async handleReorder() {
      try {
        const questionIds = this.questions.map(q => q.id)
        const response = await reorderQuestions(this.examId, questionIds)
        if (response.success) {
          this.$message.success('题目顺序已更新')
        } else {
          this.$message.error(response.message || '更新失败')
        }
      } catch (error) {
        console.error('重新排序失败:', error)
        this.$message.error('重新排序失败')
      }
    },
    
    // 删除题目
    async handleDeleteQuestion(question) {
      try {
        await this.$confirm('确定要删除这道题目吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const response = await deleteExamQuestion(this.examId, question.id)
        if (response.success) {
          this.$message.success('题目删除成功')
          this.loadQuestions()
          this.loadExamData()
        } else {
          this.$message.error(response.message || '删除失败')
        }
      } catch (error) {
        console.error('删除失败:', error)
        if (error !== 'cancel') {
          this.$message.error('删除失败')
        }
      }
    },
    
    // 添加题目对话框相关
    onQuestionTypeChange() {
      this.multipleSelection = []
      this.questionTemplates = []
      this.selectedKnowledgeTags = []
      this.loadQuestionTemplates()
    },
    
    // 搜索
    handleSearch() {
      this.loadQuestionTemplates()
    },
    
    // 表格选择
    handleSelectionChange(selection) {
      this.multipleSelection = selection
      
      // 如果有选中的随机题目，且设置了固定参数，设置选中的模板
      if (this.questionType === 2 && selection.length > 0) {
        this.selectedTemplate = selection[0]
        this.templatesForParams = selection
      }
    },
    
    // 预览题目
    handlePreview(template) {
      this.currentPreview = template
      this.previewDialogVisible = true
    },
    
    // 添加单个题目
    async handleAddSingle(template) {
      try {
        this.addingQuestions = true
        
        const questionData = {
          question_type: this.questionType,
          template_id: template.id,
          score: template.score || this.batchSettings.score, // 使用题目单独设置的分数
          order: 0,
          username: this.currentUser.username
        }
        
        // 如果是随机题目且设置了固定参数，添加参数
        if (this.questionType === 2 && this.batchSettings.fixedParams) {
          // 为当前模板生成参数
          const params = this.generateParametersForTemplate(template)
          if (params) {
            questionData.parameters = params
          }
        }
        
        console.log('添加题目数据:', questionData)
        
        const response = await addQuestionToExam(this.examId, questionData)
        console.log('添加题目响应:', response)
        
        if (response.success) {
          this.$message.success('题目添加成功')
          this.dialogVisible = false
          this.loadQuestions()
          this.loadExamData()
        } else {
          this.$message.error(response.message || '添加失败')
        }
      } catch (error) {
        console.error('添加题目失败:', error)
        this.$message.error('添加题目失败')
      } finally {
        this.addingQuestions = false
      }
    },
    
    // 批量添加
    async handleAddMultiple() {
      try {
        this.addingQuestions = true
        
        const questionsData = this.multipleSelection.map(template => {
          const data = {
            question_type: this.questionType,
            template_id: template.id,
            score: template.score || this.batchSettings.score, // 使用题目单独设置的分数
            order: 0,
            username: this.currentUser.username
          }
          
          // 如果是随机题目且设置了固定参数，添加参数
          if (this.questionType === 2 && this.batchSettings.fixedParams) {
            const params = this.generateParametersForTemplate(template)
            if (params) {
              data.parameters = params
            }
          }
          
          return data
        })
        
        console.log('批量添加题目数据:', questionsData)
        
        // 由于没有批量添加接口，我们逐个添加
        let successCount = 0
        let errorCount = 0
        
        for (const data of questionsData) {
          try {
            const response = await addQuestionToExam(this.examId, data)
            if (response.success) {
              successCount++
            } else {
              errorCount++
              console.error('添加失败:', response.message)
            }
          } catch (error) {
            errorCount++
            console.error('添加异常:', error)
          }
        }
        
        this.$message.success(`成功添加 ${successCount} 道题目${errorCount > 0 ? `，失败 ${errorCount} 道` : ''}`)
        this.dialogVisible = false
        this.loadQuestions()
        this.loadExamData()
        
      } catch (error) {
        console.error('批量添加失败:', error)
        this.$message.error('批量添加失败')
      } finally {
        this.addingQuestions = false
      }
    },
    
    // 应用批量分数设置到选中题目
    applyBatchScore() {
      if (this.multipleSelection.length === 0) {
        this.$message.warning('请先选择题目')
        return
      }
      
      this.multipleSelection.forEach(item => {
        item.score = this.batchSettings.score
      })
      
      this.$message.success(`已为 ${this.multipleSelection.length} 道题目设置分数为 ${this.batchSettings.score} 分`)
    },
    
    // 更新选中题目的分数（当单独修改某个题目的分数时）
    updateSelectionScore(question) {
      // 如果这个题目是选中的，更新选中列表中的分数
      const index = this.multipleSelection.findIndex(item => item.id === question.id)
      if (index !== -1) {
        this.multipleSelection[index].score = question.score
      }
    },
    
    // 计算选中题目的总分数
    calculateSelectedQuestionsTotal() {
      if (this.multipleSelection.length === 0) return 0
      
      return this.multipleSelection.reduce((total, item) => {
        return total + (item.score || this.batchSettings.score)
      }, 0)
    },
    
    // 保存参数
    saveParameters() {
      this.showParamsDialog = false
      this.$message.success('参数设置已保存')
    },
    
    // 对话框关闭
    handleDialogClosed() {
      this.questionType = 1
      this.searchKeyword = ''
      this.searchKnowledge = ''
      this.searchDifficulty = ''
      this.multipleSelection = []
      this.selectedKnowledgeTags = []
      this.batchSettings = { score: 5, fixedParams: false }
      this.parameters = {}
      this.selectedTemplate = null
      this.templatesForParams = []
    },
    
    // 知识点标签相关方法
    toggleKnowledgeTag(tag) {
      const index = this.selectedKnowledgeTags.indexOf(tag)
      if (index === -1) {
        this.selectedKnowledgeTags.push(tag)
      } else {
        this.selectedKnowledgeTags.splice(index, 1)
      }
      
      // 将选中的知识点标签转换为搜索关键词
      if (this.selectedKnowledgeTags.length > 0) {
        this.searchKnowledge = this.selectedKnowledgeTags.join(',')
      } else {
        this.searchKnowledge = ''
      }
      
      // 触发搜索
      this.handleSearch()
    },
    
    isKnowledgeTagSelected(tag) {
      return this.selectedKnowledgeTags.includes(tag)
    },
    
    // 获取知识点列表
    getKnowledgeList(knowledgeNames) {
      if (!knowledgeNames) return []
      return knowledgeNames.split(',').map(k => k.trim()).filter(k => k)
    },
    
    // 为模板生成参数
    generateParametersForTemplate(template) {
      if (!template.parameter_rules || !Array.isArray(template.parameter_rules)) {
        return null
      }
      
      const params = {}
      template.parameter_rules.forEach(rule => {
        if (rule.name) {
          // 如果已经设置了参数值，使用设置的值，否则使用中间值
          if (this.parameters[rule.name] !== undefined) {
            params[rule.name] = this.parameters[rule.name]
          } else {
            // 使用最小值和最大值的中间值
            const min = parseFloat(rule.min) || 0
            const max = parseFloat(rule.max) || 10
            params[rule.name] = Math.round((min + max) / 2)
          }
        }
      })
      
      return Object.keys(params).length > 0 ? params : null
    },
    
    // 工具函数
    formatContent(content) {
      if (!content) return ''
      return content
        .replace(/\n/g, '<br>')
        .replace(/_{6}/g, '<span class="blank-space">_______</span>')
        .replace(/\{\{([^}]+)\}\}/g, '<span class="parameter">$1</span>')
    },
    
    formatTemplateContent(template, parameters) {
      if (!template) return ''
      let content = template
      if (parameters) {
        Object.keys(parameters).forEach(key => {
          const placeholder = `{{${key}}}`
          const regex = new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')
          content = content.replace(regex, `<span class="parameter-value">${parameters[key]}</span>`)
        })
      }
      return this.formatContent(content)
    },
    
    getDifficultyType(difficulty) {
      const typeMap = {
        1: 'success',
        2: 'info',
        3: '',
        4: 'warning',
        5: 'danger'
      }
      return typeMap[difficulty] || ''
    },
    
    getDifficultyLabel(difficulty) {
      const labelMap = {
        1: '简单',
        2: '较易',
        3: '中等',
        4: '较难',
        5: '困难'
      }
      return labelMap[difficulty] || '未知'
    },
    
    getKnowledgePoints(question) {
      if (question.template_info && question.template_info.knowledge_points) {
        return Array.isArray(question.template_info.knowledge_points) 
          ? question.template_info.knowledge_points.join('、')
          : question.template_info.knowledge_points
      }
      return '无'
    },
    
    getDifficulty(question) {
      if (question.template_info && question.template_info.difficulty) {
        return question.template_info.difficulty
      }
      return '未知'
    },
    
    countBlanks(content) {
      if (!content) return 0
      const blanks = content.match(/_{6}/g)
      return blanks ? blanks.length : 0
    },

    clearAllKnowledgeTags() {
        this.selectedKnowledgeTags = []
        this.searchKnowledge = ''
        this.handleSearch()
    },
  }
}
</script>

<style lang="scss" scoped>
.manage-questions-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  
  .exam-header-card {
    margin-bottom: 20px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    
    ::v-deep .el-card__body {
      padding: 20px;
    }
    
    .exam-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      .exam-info {
        h2 {
          margin: 0 0 10px 0;
          color: white;
        }
        
        .exam-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          
          .meta-item {
            display: flex;
            align-items: center;
            
            i {
              margin-right: 5px;
            }
            
            ::v-deep .el-tag {
              margin-left: 5px;
            }
          }
        }
      }
      
      .exam-actions {
        .el-button {
          margin-left: 10px;
        }
      }
    }
  }
  
  .questions-card, .empty-card {
    border-radius: 8px;
    margin-bottom: 20px;
    
    ::v-deep .el-card__header {
      background: #f8f9fa;
      border-bottom: 1px solid #e4e7ed;
    }
  }
  
  .question-item {
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    margin-bottom: 15px;
    padding: 15px;
    transition: all 0.3s;
    background: white;
    
    &:hover {
      box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
      border-color: #409EFF;
    }
    
    .question-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 1px solid #f0f0f0;
      
      .question-title {
        display: flex;
        align-items: center;
        gap: 10px;
        
        .drag-handle {
          cursor: move;
          color: #909399;
          
          &:hover {
            color: #409EFF;
          }
        }
        
        .order-badge {
          background: #409EFF;
          color: white;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
        }
        
        .score-badge {
          background: #67C23A;
          color: white;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
        }
        
        .params-badge {
          background: #E6A23C;
          color: white;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
          
          i {
            margin-right: 3px;
          }
        }
      }
      
      .question-actions {
        .el-button {
          margin-left: 5px;
        }
      }
    }
    
    .question-content {
      .question-preview {
        margin-bottom: 10px;
        padding: 10px;
        background: #f8f9fa;
        border-radius: 4px;
        min-height: 60px;
        
        .parameters-panel {
          margin-top: 10px;
          
          .el-tag {
            margin-right: 5px;
            margin-bottom: 5px;
          }
        }
      }
      
      .question-meta {
        display: flex;
        gap: 20px;
        font-size: 12px;
        color: #909399;
        
        .meta-item {
          display: flex;
          align-items: center;
          
          i {
            margin-right: 5px;
          }
        }
      }
    }
  }
  
    .selected-questions-stats {
      background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
      border-radius: 8px;
      padding: 15px;
      margin-top: 20px;
      border: 1px solid #e4e7ed;
      
      h5 {
        margin: 0 0 12px 0;
        color: #409EFF;
        font-size: 14px;
        font-weight: 500;
        display: flex;
        align-items: center;
        
        i {
          margin-right: 6px;
        }
      }
      
      .stats-list {
        max-height: 200px;
        overflow-y: auto;
        padding: 8px;
        background: white;
        border-radius: 6px;
        border: 1px solid #e4e7ed;
        
        .stat-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 12px;
          border-bottom: 1px solid #f0f0f0;
          
          &:last-child {
            border-bottom: none;
          }
          
          .stat-title {
            flex: 1;
            font-size: 13px;
            color: #606266;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin-right: 10px;
          }
          
          .stat-score {
            font-size: 13px;
            color: #67C23A;
            font-weight: 500;
            background: #f0f9eb;
            padding: 2px 8px;
            border-radius: 4px;
            border: 1px solid #c2e7b0;
          }
        }
      }
      
      .stats-total {
        margin-top: 12px;
        text-align: right;
        font-size: 14px;
        color: #409EFF;
        font-weight: 500;
        padding-top: 8px;
        border-top: 1px solid #e4e7ed;
        
        &::before {
          content: '📊 ';
          margin-right: 5px;
        }
      }
    }

  .dialog-content {
    .question-type-selector {
      margin-bottom: 20px;
      text-align: center;
      
      ::v-deep .el-radio {
        margin: 0 10px;
      }
    }
    
    .question-search {
      margin-bottom: 20px;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 15px;
      
      .knowledge-tags-filter {
        width: 100%;
        margin-top: 15px;
        padding: 12px 15px;
        background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
        border-radius: 8px;
        border: 1px solid #e4e7ed;
        
        .knowledge-tags-title {
          display: flex;
          align-items: center;
          margin-bottom: 10px;
          color: #409EFF;
          font-size: 14px;
          font-weight: 500;
          
          i {
            margin-right: 6px;
            font-size: 16px;
          }
        }
        
        .knowledge-tags-container {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          
          .knowledge-tag-btn {
            transition: all 0.3s ease;
            border-radius: 16px;
            padding: 4px 12px;
            height: auto;
            min-width: 0;
            font-size: 12px;
            border: 1px solid transparent;
            
            &:not(.is-active) {
              background: white;
              border-color: #e4e7ed;
              color: #606266;
              
              &:hover {
                border-color: #409EFF;
                color: #409EFF;
                transform: translateY(-1px);
                box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
              }
            }
            
            &.is-active {
              background: linear-gradient(135deg, #409EFF 0%, #0079FF 100%);
              border-color: #409EFF;
              color: white;
              box-shadow: 0 2px 6px rgba(64, 158, 255, 0.4);
              font-weight: 500;
              
              &:hover {
                background: linear-gradient(135deg, #0079FF 0%, #0062CC 100%);
                transform: translateY(-1px);
                box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4);
              }
            }
          }
        }
        
        .knowledge-tags-info {
          margin-top: 8px;
          font-size: 12px;
          color: #909399;
          
          .selected-count {
            color: #409EFF;
            font-weight: 500;
            margin: 0 3px;
          }
        }
      }
    }
    }
    
    .question-list-container {
      ::v-deep .el-table {
        th {
          background: #f8f9fa;
        }
        
        .knowledge-tags {
          .el-tag {
            margin: 2px;
            background: #f0f9ff;
            border-color: #c6e2ff;
            color: #409EFF;
            border-radius: 12px;
            height: 24px;
            line-height: 22px;
            font-size: 12px;
            
            &:hover {
              background: #d9ecff;
              transform: translateY(-1px);
              transition: all 0.2s;
            }
          }
        }
    }
    
    .batch-settings {
      margin-top: 20px;
      padding: 15px;
      background: #f8f9fa;
      border-radius: 4px;
      
      h4 {
        margin: 0 0 15px 0;
      }
    }
  }
  
  .preview-content, .preview-parameters {
    padding: 15px;
    background: #f8f9fa;
    border-radius: 4px;
    margin: 10px 0;
    
    .preview-answer {
      margin-top: 10px;
      padding: 10px;
      background: #e8f4ff;
      border-radius: 4px;
    }
  }
  
  .param-range {
    margin-left: 10px;
    font-size: 12px;
    color: #909399;
  }
  
  @media (max-width: 768px) {
    .exam-header {
      flex-direction: column;
      align-items: flex-start !important;
      
      .exam-actions {
        margin-top: 20px;
        
        .el-button {
          margin-left: 0 !important;
          margin-right: 10px;
          margin-bottom: 10px;
        }
      }
    }
  }
}

@media (max-width: 768px) {
    .dialog-content {
      .question-search {
        flex-direction: column;
        align-items: stretch;
        
        .el-input, .el-select, .el-button {
          width: 100% !important;
          margin-right: 0 !important;
          margin-bottom: 10px;
        }
        
        .knowledge-tags-filter {
          .knowledge-tags-container {
            justify-content: center;
          }
        }
      }
    }
  }
</style>