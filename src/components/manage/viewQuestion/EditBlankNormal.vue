<template>
  <div class="regular-question-edit-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h1>{{ isEditMode ? '编辑填空题模板' : '创建填空题模板' }}</h1>
        <el-breadcrumb separator="/" class="breadcrumb">
          <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
          <el-breadcrumb-item :to="{ path: '/manage/view-blank-normal' }">模板管理</el-breadcrumb-item>
          <el-breadcrumb-item>{{ isEditMode ? '编辑模板' : '创建模板' }}</el-breadcrumb-item>
        </el-breadcrumb>
      </div>
      <div class="header-actions">
        <el-button @click="goBack">返回列表</el-button>
        <el-button type="primary" @click="saveTemplate" :loading="saving">
          {{ saving ? '保存中...' : '保存模板' }}
        </el-button>
      </div>
    </div>

    <!-- 主要内容区域 -->
    <div class="main-content">
      <el-row :gutter="20">
        <!-- 左侧编辑区 -->
        <el-col :span="16">
          <el-card shadow="never" class="edit-card">
            <!-- 题目内容编辑 -->
            <div class="edit-section">
              <div class="section-header">
                <i class="el-icon-edit-outline"></i>
                <h3>题目内容编辑</h3>
              </div>
              <div class="section-content">
                <!-- 富文本编辑器 -->
                <div class="rich-text-editor">
                  <div class="editor-toolbar">
                    <el-button-group>
                      <el-button size="small" @click="insertBlank" title="插入填空">
                        <i class="el-icon-edit-outline"></i> 插入填空
                      </el-button>
                      <el-button size="small" @click="showFormulaEditor" title="插入公式">
                        <i class="el-icon-plus"></i> 插入公式
                      </el-button>
                    </el-button-group>
                  </div>
                  
                  <!-- 编辑器区域 -->
                  <div class="editor-wrapper">
                    <Toolbar
                      :editor="editorRef"
                      :defaultConfig="toolbarConfig"
                      :mode="mode"
                      style="border-bottom: 1px solid #ccc"
                    />
                    <Editor
                      :defaultConfig="editorConfig"
                      :mode="mode"
                      v-model="template.content"
                      @onCreated="handleCreated"
                      style="height: 300px; overflow-y: hidden;"
                    />
                  </div>
                  
                  <div class="editor-tip">
                    <p><i class="el-icon-info"></i> 提示：</p>
                    <p>1. 使用"插入填空"按钮添加"______"，系统会自动识别为填空题的空缺部分</p>
                    <p>2. 公式使用LaTeX语法，如 \frac{a}{b} 表示分数，x^{2} 表示x的平方</p>
                    <p>3. 在编辑器中公式以原始LaTeX格式显示，预览时会渲染为数学公式</p>
                  </div>
                </div>
              </div>
            </div>

            <!-- 答案设置 -->
            <div class="edit-section" v-if="blankCount > 0">
              <div class="section-header">
                <i class="el-icon-s-check"></i>
                <h3>填空答案设置</h3>
              </div>
              <div class="section-content">
                <div class="blanks-container">
                  <div v-for="(blank, index) in blanks" :key="index" class="blank-item">
                    <div class="blank-header">
                      <span class="blank-label">填空 {{ index + 1 }}</span>
                      <div class="blank-operations">
                        <el-button
                          type="primary"
                          size="mini"
                          @click="insertFormulaToBlank(index)"
                          title="添加公式答案"
                        >
                          <i class="el-icon-plus"></i> 公式
                        </el-button>
                      </div>
                    </div>
                    <el-input
                      v-model="blanks[index].answer"
                      type="textarea"
                      :rows="2"
                      placeholder="输入答案内容，支持LaTeX公式（如 \frac{a}{b} 表示分数）..."
                      @input="updateAnswer"
                      class="blank-input"
                    />
                    <div class="blank-preview" v-if="blanks[index].answer">
                      <div class="preview-label">答案预览：</div>
                      <div class="preview-content" v-html="renderAnswerPreview(blanks[index].answer)"></div>
                    </div>
                  </div>
                </div>
                
                <div class="blanks-summary">
                  <p><i class="el-icon-success"></i> 已检测到 {{ blankCount }} 个填空位置</p>
                  <p>每个填空对应的答案会按顺序保存，确保答案数量与填空数量一致</p>
                </div>
              </div>
            </div>

            <!-- 题目属性 -->
            <div class="edit-section">
              <div class="section-header">
                <i class="el-icon-setting"></i>
                <h3>题目属性</h3>
              </div>
              <div class="section-content">
                <el-form :model="template" label-width="100px">
                  <!-- 难度设置 -->
                  <el-form-item label="难度等级">
                    <el-rate 
                      v-model="template.difficulty" 
                      :max="5" 
                      show-text 
                      :texts="['简单', '较易', '中等', '较难', '困难']"
                    />
                  </el-form-item>
                  
                  <!-- 知识点选择 -->
                  <el-form-item label="关联知识点">
                    <el-select
                      v-model="selectedKnowledgeIds"
                      multiple
                      filterable
                      remote
                      :remote-method="searchKnowledge"
                      placeholder="请选择知识点"
                      :loading="knowledgeLoading"
                      @change="handleKnowledgeChange"
                      clearable
                      style="width: 100%"
                    >
                      <el-option
                        v-for="item in filteredKnowledgeOptions"
                        :key="item.id"
                        :label="getKnowledgeDisplayLabel(item)"
                        :value="item.id"
                      />
                      <div slot="empty" class="knowledge-empty">
                        {{ knowledgeLoading ? '加载中...' : '暂无数据' }}
                      </div>
                    </el-select>
                    
                    <!-- 已选知识点标签 -->
                    <div v-if="selectedKnowledgeIds.length > 0" class="selected-knowledge-tags">
                      <el-tag
                        v-for="knowledge in selectedKnowledgeList"
                        :key="knowledge.id"
                        closable
                        @close="removeKnowledge(knowledge.id)"
                        :type="getKnowledgeTagType(knowledge.level)"
                        size="small"
                        class="knowledge-tag"
                      >
                        <i v-if="knowledge.level === 1" class="el-icon-star-on"></i>
                        <i v-else-if="knowledge.level === 2" class="el-icon-star-off"></i>
                        <i v-else class="el-icon-star-off"></i>
                        {{ knowledge.name }}
                      </el-tag>
                    </div>
                    
                    <div class="knowledge-tip">
                      <p><i class="el-icon-info"></i> 可选择任意级别知识点，支持自由组合，最多可选择5个知识点</p>
                    </div>
                  </el-form-item>
                  
                  <!-- 题目备注 -->
                  <el-form-item label="题目备注">
                    <el-input
                      v-model="template.remark"
                      type="textarea"
                      :rows="3"
                      placeholder="可输入题目备注信息（选填）"
                      maxlength="200"
                      show-word-limit
                    />
                  </el-form-item>
                </el-form>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- 右侧预览区 -->
        <el-col :span="8">
          <el-card shadow="never" class="preview-card">
            <div class="section-header">
              <i class="el-icon-view"></i>
              <h3>题目预览</h3>
            </div>
            
            <div class="preview-content">
              <!-- 题目基本信息 -->
              <div class="preview-meta">
                <div class="meta-item">
                  <span class="meta-label">难度：</span>
                  <span class="meta-value">
                    <el-rate
                      v-model="template.difficulty"
                      disabled
                      :max="5"
                      :texts="['简单', '较易', '中等', '较难', '困难']"
                    />
                  </span>
                </div>
                <div v-if="selectedKnowledgeList.length > 0" class="meta-item">
                  <span class="meta-label">知识点：</span>
                  <span class="meta-value">
                    <el-tag
                      v-for="knowledge in selectedKnowledgeList"
                      :key="knowledge.id"
                      :type="getKnowledgeTagType(knowledge.level)"
                      size="mini"
                      class="knowledge-tag-preview"
                    >
                      {{ knowledge.name }}
                    </el-tag>
                  </span>
                </div>
              </div>
              
              <!-- 题目内容预览 -->
              <div class="question-preview-section">
                <div class="preview-header">
                  <i class="el-icon-tickets"></i>
                  <span>题目内容</span>
                </div>
                <div class="question-preview">
                  <div v-if="template.content" v-html="renderPreviewContent()" class="preview-content-text"></div>
                  <div v-else class="preview-placeholder">
                    <i class="el-icon-edit"></i>
                    <p>请编辑题目内容</p>
                  </div>
                </div>
              </div>
              
              <!-- 答案预览 -->
              <div v-if="blankCount > 0 && hasAnswers" class="answer-preview-section">
                <div class="preview-header">
                  <i class="el-icon-s-check"></i>
                  <span>答案预览</span>
                </div>
                <div class="answer-preview">
                  <div v-for="(blank, index) in blanks" :key="index" class="answer-item">
                    <span class="answer-label">填空 {{ index + 1 }}：</span>
                    <span class="answer-value" v-html="renderAnswerPreview(blank.answer)"></span>
                  </div>
                </div>
              </div>
              
              <!-- 无答案提示 -->
              <div v-if="blankCount > 0 && !hasAnswers" class="no-answer-tip">
                <el-alert
                  title="请填写所有填空的答案"
                  type="warning"
                  description="已检测到填空位置，但尚未填写完整答案"
                  show-icon
                  :closable="false"
                />
              </div>
              
              <!-- 验证信息 -->
              <div class="validation-info">
                <div class="validation-item" :class="{ 'valid': blankCount > 0 }">
                  <i :class="blankCount > 0 ? 'el-icon-success' : 'el-icon-warning'"></i>
                  <span>填空数量：{{ blankCount }} 个</span>
                </div>
                <div class="validation-item" :class="{ 'valid': hasAnswers }">
                  <i :class="hasAnswers ? 'el-icon-success' : 'el-icon-warning'"></i>
                  <span>答案填写：{{ hasAnswers ? '完整' : '不完整' }}</span>
                </div>
                <div class="validation-item" :class="{ 'valid': blankCount === answerCount }">
                  <i :class="blankCount === answerCount ? 'el-icon-success' : 'el-icon-warning'"></i>
                  <span>答案匹配：{{ blankCount === answerCount ? '匹配' : '不匹配' }}</span>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 公式编辑器弹窗 -->
    <el-dialog 
      :visible.sync="showFormulaDialog" 
      :title="formulaTarget === 'blank' ? '为填空添加公式' : '插入公式'" 
      width="600px"
      custom-class="formula-dialog"
    >
      <div class="formula-editor-container">
        <div class="formula-tip">
          <p><i class="el-icon-info"></i> 支持LaTeX格式的数学公式，例如：\frac{a}{b} 或 E=mc^2</p>
        </div>
        <el-input
          v-model="formulaText"
          type="textarea"
          :rows="4"
          placeholder="请输入公式，支持LaTeX格式"
          @keydown.ctrl.enter="insertFormula"
        />
        <div class="formula-examples">
          <h4>常用公式示例：</h4>
          <div class="examples-grid">
            <div class="example-item" @click="insertExample('\\frac{a}{b}')">分数 $\frac{a}{b}$</div>
            <div class="example-item" @click="insertExample('x^{2} + y^{2} = z^{2}')">平方 $x^2 + y^2 = z^2$</div>
            <div class="example-item" @click="insertExample('\\sqrt{x}')">平方根 $\sqrt{x}$</div>
            <div class="example-item" @click="insertExample('\\alpha, \\beta, \\gamma')">希腊字母 $\alpha, \beta, \gamma$</div>
            <div class="example-item" @click="insertExample('\\sum_{i=1}^{n} i')">求和 $\sum_{i=1}^{n} i$</div>
            <div class="example-item" @click="insertExample('\\int_{a}^{b} f(x) dx')">积分 $\int_a^b f(x) dx$</div>
          </div>
        </div>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="showFormulaDialog = false">取消</el-button>
        <el-button type="primary" @click="insertFormula">确定</el-button>
      </div>
    </el-dialog>

    <!-- 加载中遮罩 -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-content">
        <i class="el-icon-loading"></i>
        <p>加载模板数据中...</p>
      </div>
    </div>
  </div>
</template>

<script>
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import katex from 'katex';
import 'katex/dist/katex.min.css';

// 导入知识点API
import { 
  getKnowledgePointsFlat3
} from '@/api/knowledge';

export default {
  name: 'RegularFillBlankTemplateEdit',
  components: {
    Editor,
    Toolbar
  },
    data() {
        return {
            // 是否为编辑模式
            isEditMode: false,
            templateId: null,
            loading: false,
            saving: false,
            
            // 知识点数据
            knowledgeLoading: false,
            knowledgeFlatList: [],
            filteredKnowledgeOptions: [],
            selectedKnowledgeIds: [],
            selectedKnowledgeList: [],
            
            // 题目模板数据
            template: {
            content: '',
            correct_answer: [],
            difficulty: 3,
            knowledge_ids: [],
            knowledge_names: [],
            question_image: '',
            remark: '',
            },
            
            // 填空答案设置
            blanks: [],
            
            // 编辑器相关
            editorRef: null,
            mode: 'default',
            showFormulaDialog: false,
            formulaText: '',
            formulaTarget: 'editor', // 'editor' 或 'blank'
            formulaTargetIndex: -1, // 填空索引
            
            // 编辑器配置
            editorConfig: {
            placeholder: '请输入题目内容，使用"插入填空"按钮或直接输入"______"添加填空题的空缺部分...',
            MENU_CONF: {
                // 上传图片配置
                uploadImage: {
                server: '/api/upload',
                fieldName: 'image',
                maxFileSize: 2 * 1024 * 1024, // 2M
                allowedFileTypes: ['image/*'],
                onSuccess(file, res) {
                    console.log(`${file.name} 上传成功`, res)
                },
                onFailed(file, res) {
                    console.log(`${file.name} 上传失败`, res)
                },
                onError(file, err, res) {
                    console.log(`${file.name} 上传出错`, err, res)
                },
                }
            }
            },
            
            // 工具栏配置
            toolbarConfig: {
            toolbarKeys: [
                'headerSelect',
                '|',
                'bold',
                'italic',
                'underline',
                'through',
                '|',
                'color',
                'bgColor',
                '|',
                'fontSize',
                'fontFamily',
                'lineHeight',
                '|',
                'bulletedList',
                'numberedList',
                'todo',
                '|',
                'emotion',
                'insertLink',
                'insertImage',
                'insertTable',
                'codeBlock',
                'divider',
                '|',
                'undo',
                'redo'
            ]
            }
        };
    },
  computed: {
    // 计算填空数量
    blankCount() {
      if (!this.template.content) return 0;
      // 统计"______"的数量
      const blankMatches = this.template.content.match(/_{6}/g);
      return blankMatches ? blankMatches.length : 0;
    },
    // 计算答案数量
    answerCount() {
      return this.blanks.length;
    },
    // 检查是否有答案
    hasAnswers() {
      if (this.blankCount === 0) return false;
      return this.blanks.length > 0 && this.blanks.every(blank => blank.answer && blank.answer.trim());
    }
  },
    watch: {
        // 监听题目内容变化，自动检测填空位置
        'template.content': function(newContent) {
            this.updateBlanksFromContent();
        },
        // 监听知识点ID变化
        selectedKnowledgeIds: {
            handler(newVal) {
            this.template.knowledge_ids = newVal;
            this.updateSelectedKnowledgeList();
            },
            deep: true
        }
    },
  async mounted() {
    // 检查是否为编辑模式
    this.templateId = this.$route.query.id;
    this.isEditMode = !!this.templateId;
    
    // 设置页面标题
    document.title = this.isEditMode ? '编辑填空题模板' : '创建填空题模板';
    
    // 加载知识点数据
    await this.fetchKnowledgeData();
    
    // 如果是编辑模式，加载模板数据
    if (this.isEditMode) {
      await this.loadTemplateData();
    }

    // 初始化编辑器
    this.$nextTick(() => {
        this.initializeEditor();
    });
  },
  methods: {
    initializeEditor() {
        // 如果有编辑器实例，设置内容
        if (this.editorRef && this.template.content) {
            this.editorRef.setHtml(this.template.content);
        }
    },
    // 加载知识点数据
    async fetchKnowledgeData() {
        this.knowledgeLoading = true;
        try {
            const response = await getKnowledgePointsFlat3();
            this.knowledgeFlatList = response.data || [];
            
            // 为每个知识点添加父级路径信息
            this.addParentPathToKnowledgeList();
            
            this.filteredKnowledgeOptions = [...this.knowledgeFlatList];
            
            // 如果是编辑模式，这里可以处理已选知识点的显示
            if (this.isEditMode && this.selectedKnowledgeIds.length > 0) {
            // 确保已选知识点在选项中
            this.updateSelectedKnowledgeOptions();
            }
        } catch (error) {
            console.error('加载知识点数据失败:', error);
            this.$message.error('加载知识点数据失败');
        } finally {
            this.knowledgeLoading = false;
        }
    },

    // 新增方法：为知识点添加父级路径信息
    addParentPathToKnowledgeList() {
        // 创建ID到知识点的映射
        const knowledgeMap = {};
        this.knowledgeFlatList.forEach(item => {
            knowledgeMap[item.id] = item;
        });
        
        // 为每个知识点添加父级路径
        this.knowledgeFlatList.forEach(item => {
            this.addParentPath(item, knowledgeMap);
        });
    },

    // 递归添加父级路径
    addParentPath(item, knowledgeMap) {
        if (!item.parent_id) {
            item.parent_name = null;
            item.full_path = item.name;
            return;
        }
        
        const parent = knowledgeMap[item.parent_id];
        if (parent) {
            item.parent_name = parent.name;
            // 递归获取完整路径
            this.addParentPath(parent, knowledgeMap);
            item.full_path = `${parent.full_path} > ${item.name}`;
        } else {
            item.parent_name = null;
            item.full_path = item.name;
        }
    },

    // 新增方法：更新已选知识点的选项
    updateSelectedKnowledgeOptions() {
        // 确保已选的知识点在选项列表中
        this.selectedKnowledgeIds.forEach(id => {
            const exists = this.filteredKnowledgeOptions.some(item => item.id === id);
            if (!exists) {
            // 如果不在当前选项中，尝试从完整列表中查找
            const knowledge = this.knowledgeFlatList.find(item => item.id === id);
            if (knowledge) {
                this.filteredKnowledgeOptions.push(knowledge);
            }
            }
        });
    },
    
    // 计算知识点的显示标签
    getKnowledgeDisplayLabel(knowledge) {
        if (!knowledge) return '';
        
        // 如果有完整路径，显示完整路径
        if (knowledge.full_path) {
            return knowledge.full_path;
        }
        
        // 否则显示名称和层级
        let label = knowledge.name;
        if (knowledge.level) {
            label += ` (${knowledge.level}级)`;
        }
        if (knowledge.parent_name) {
            label = `${knowledge.parent_name} > ${label}`;
        }
        return label;
    },
    
    // 搜索知识点
    searchKnowledge(query) {
        if (query) {
            this.filteredKnowledgeOptions = this.knowledgeFlatList.filter(item => {
            // 搜索名称
            if (item.name.toLowerCase().includes(query.toLowerCase())) {
                return true;
            }
            
            // 搜索完整路径
            if (item.full_path && item.full_path.toLowerCase().includes(query.toLowerCase())) {
                return true;
            }
            
            // 搜索描述
            if (item.description && item.description.toLowerCase().includes(query.toLowerCase())) {
                return true;
            }
            
            return false;
            });
        } else {
            this.filteredKnowledgeOptions = [...this.knowledgeFlatList];
        }
    },
    
    // 更新已选知识点列表
    updateSelectedKnowledgeList() {
        this.selectedKnowledgeList = this.knowledgeFlatList.filter(item => 
            this.selectedKnowledgeIds.includes(item.id)
        );
        
        // 更新知识点名称数组
        this.template.knowledge_names = this.selectedKnowledgeList.map(item => item.name);
        
        // 更新知识点ID数组（确保顺序一致）
        this.template.knowledge_ids = this.selectedKnowledgeList.map(item => item.id);
        
        console.log('已选知识点列表:', this.selectedKnowledgeList);
        console.log('知识点名称:', this.template.knowledge_names);
        console.log('知识点ID:', this.template.knowledge_ids);
    },
    
    // 处理知识点选择变化
    handleKnowledgeChange() {
      // 限制最多选择5个
      if (this.selectedKnowledgeIds.length > 5) {
        this.$message.warning('最多只能选择5个知识点');
        this.selectedKnowledgeIds = this.selectedKnowledgeIds.slice(0, 5);
      }
    },
    
    // 删除已选知识点
    removeKnowledge(knowledgeId) {
        const index = this.selectedKnowledgeIds.indexOf(knowledgeId);
        if (index > -1) {
            this.selectedKnowledgeIds.splice(index, 1);
        }
        
        // 从 selectedKnowledgeList 中移除
        const listIndex = this.selectedKnowledgeList.findIndex(item => item.id === knowledgeId);
        if (listIndex > -1) {
            this.selectedKnowledgeList.splice(listIndex, 1);
        }
        
        this.$forceUpdate(); // 强制更新视图
    },
    
    // 获取知识点的标签类型
    getKnowledgeTagType(level) {
      switch(level) {
        case 1: return 'primary';
        case 2: return 'success';
        case 3: return 'warning';
        default: return 'info';
      }
    },
    
    // 加载模板数据
    async loadTemplateData() {
        this.loading = true;
        try {
            const response = await this.$axios.get(`/blank-normal/detail/${this.templateId}`);
            const template = response.data;
            
            // 填充模板数据
            this.template = {
            content: template.content,
            correct_answer: template.correct_answer,
            difficulty: template.difficulty,
            knowledge_ids: [],
            knowledge_names: [],
            remark: template.remark || '',
            };
            
            // 处理知识点数据
            if (template.knowledge_ids) {
            // 处理知识点ID字符串
            const knowledgeIdStr = template.knowledge_ids;
            if (knowledgeIdStr) {
                // 将逗号分隔的字符串转换为数组
                const knowledgeIds = knowledgeIdStr.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
                this.template.knowledge_ids = knowledgeIds;
                this.selectedKnowledgeIds = knowledgeIds;
                
                // 更新知识点列表
                this.updateSelectedKnowledgeList();
            }
            }
            
            if (template.knowledge_names) {
            // 处理知识点名称字符串
            const knowledgeNameStr = template.knowledge_names;
            if (knowledgeNameStr) {
                // 将逗号分隔的字符串转换为数组
                const knowledgeNames = knowledgeNameStr.split(',').map(name => name.trim()).filter(name => name);
                this.template.knowledge_names = knowledgeNames;
            }
            }
            
            // 设置答案
            this.initializeBlanks();
            
            this.$message.success('模板数据加载成功');
        } catch (error) {
            console.error('加载模板数据失败:', error);
            this.$message.error('加载模板数据失败');
            this.goBack();
        } finally {
            this.loading = false;
        }
    },
    
    // 初始化填空数组
    initializeBlanks() {
      if (this.template.correct_answer && this.template.correct_answer.length > 0) {
        // 如果已经有答案，使用现有答案
        this.blanks = this.template.correct_answer.map(answer => ({
          answer: answer,
          hasFormula: this.hasFormula(answer)
        }));
      } else {
        // 否则从内容中检测填空位置
        this.updateBlanksFromContent();
      }
    },
    
    // 从内容更新填空数组
    updateBlanksFromContent() {
      const blankCount = this.blankCount;
      
      if (blankCount === 0) {
        this.blanks = [];
        return;
      }
      
      // 如果现有的填空数量与检测到的数量不一致，重新初始化
      if (this.blanks.length !== blankCount) {
        const newBlanks = [];
        for (let i = 0; i < blankCount; i++) {
          // 保留原有的答案，如果有的话
          const existingAnswer = this.blanks[i] ? this.blanks[i].answer : '';
          newBlanks.push({
            answer: existingAnswer,
            hasFormula: this.hasFormula(existingAnswer)
          });
        }
        this.blanks = newBlanks;
      }
      
      // 更新答案
      this.updateAnswer();
    },
    
    // 更新答案
    updateAnswer() {
      // 构建答案数组
      const answers = this.blanks.map(blank => blank.answer);
      this.template.correct_answer = answers;
    },
    
    // 检查文本是否包含公式
    hasFormula(text) {
      if (!text) return false;
      // 检查是否包含LaTeX公式语法
      const formulaPattern = /\\[a-zA-Z]+\{.*?\}|\\[a-zA-Z]+|\^\{[^}]*\}|_[a-zA-Z0-9]|\\frac\{[^}]*\}\{[^}]*\}/;
      return formulaPattern.test(text);
    },
    
    // 保存模板
    async saveTemplate() {
      try {
        // 验证表单数据
        if (!this.template.content || this.template.content.trim() === '') {
          this.$message.error('题目内容不能为空');
          return;
        }
        
        if (this.blankCount === 0) {
          this.$message.error('请至少添加一个填空位置（使用"______"）');
          return;
        }
        
        // 验证所有填空都有答案
        if (!this.hasAnswers) {
          this.$message.error('请填写所有填空的答案');
          return;
        }
        
        // 验证答案数量与填空数量是否一致
        if (this.blankCount !== this.answerCount) {
          this.$message.error('填空数量与答案数量不一致，请检查');
          return;
        }
        
        // 获取用户ID
        const uid = this.$store.state.User.uid;
        if (!uid) {
          this.$message.error('用户未登录');
          return;
        }
        
        // 构建提交数据
        const formData = {
          content: this.template.content,
          correct_answer: this.template.correct_answer,
          difficulty: this.template.difficulty,
          knowledge_ids: this.template.knowledge_ids,
          knowledge_names: this.template.knowledge_names,
          remark: this.template.remark || ''
        };
        
        this.saving = true;
        
        if (this.isEditMode) {
          // 编辑模式：调用更新接口
          const response = await this.$axios.put(
            `/blank-normal/update/${this.templateId}`,
            formData,
            { params: { uid } }
          );
          
          if (response.status === 200) {
            this.$message.success('模板更新成功');
            this.$notify({
              title: '更新成功',
              message: '填空题模板已成功更新',
              type: 'success',
              duration: 3000
            });
            
            // 返回列表页
            setTimeout(() => {
              this.goBack();
            }, 1500);
          }
        } else {
          // 创建模式：调用创建接口
          const response = await this.$axios.post(
            '/blank-normal/save',
            formData,
            { params: { uid } }
          );
          
          if (response.status === 201) {
            this.$message.success('模板创建成功');
            this.$notify({
              title: '创建成功',
              message: '填空题模板已成功创建',
              type: 'success',
              duration: 3000
            });
            
            // 重置表单
            this.resetForm();
            
            // 可选：返回列表页
            // this.goBack();
          }
        }
        
      } catch (error) {
        console.error('保存模板失败:', error);
        
        // 从错误响应中获取详细错误信息
        let errorMessage = this.isEditMode ? '更新失败' : '创建失败';
        if (error.response && error.response.data) {
          if (typeof error.response.data === 'string') {
            errorMessage = error.response.data;
          } else if (error.response.data.detail) {
            errorMessage = error.response.data.detail;
          }
        } else if (error.message) {
          errorMessage = error.message;
        }
        
        this.$message.error(errorMessage);
        
      } finally {
        this.saving = false;
      }
    },
    
    // 重置表单
    resetForm() {
      this.template = {
        content: '',
        correct_answer: [],
        difficulty: 3,
        knowledge_ids: [],
        knowledge_names: [],
        remark: '',
      };
      this.selectedKnowledgeIds = [];
      this.selectedKnowledgeList = [];
      this.blanks = [];
      
      // 重置编辑器内容
      if (this.editorRef) {
        this.editorRef.setHtml('');
      }
      
      this.$message.success('表单已重置');
    },
    
    // 返回列表页
    goBack() {
      this.$router.push('/manage/view-blank-normal');
    },
    
    // 编辑器创建回调
    handleCreated(editor) {
      this.editorRef = editor;
    },
    
    // 插入填空
    insertBlank() {
      this.insertText('______');
    },
    
    // 插入文本
    insertText(text) {
      if (this.editorRef) {
        this.editorRef.insertText(text);
        this.editorRef.focus();
      } else {
        this.$message.warning('编辑器未初始化');
      }
    },
    
    // 显示公式编辑器
    showFormulaEditor() {
      this.formulaTarget = 'editor';
      this.formulaText = '';
      this.showFormulaDialog = true;
    },
    
    // 为填空添加公式
    insertFormulaToBlank(index) {
      this.formulaTarget = 'blank';
      this.formulaTargetIndex = index;
      this.formulaText = '';
      this.showFormulaDialog = true;
    },
    
    // 插入公式
    insertFormula() {
      if (!this.formulaText.trim()) {
        this.$message.warning('请输入公式内容');
        return;
      }
      
      if (this.formulaTarget === 'editor') {
        // 插入到题目内容编辑器
        this.insertText(this.formulaText);
      } else if (this.formulaTarget === 'blank' && this.formulaTargetIndex >= 0) {
        // 插入到填空答案
        const currentAnswer = this.blanks[this.formulaTargetIndex].answer;
        this.blanks[this.formulaTargetIndex].answer = currentAnswer + this.formulaText;
        this.updateAnswer();
      }
      
      this.showFormulaDialog = false;
      this.formulaText = '';
    },
    
    // 插入公式示例
    insertExample(example) {
      this.formulaText = example;
    },
    
    // 渲染预览内容
    renderPreviewContent() {
      if (!this.template.content) return '';
      
      let content = this.template.content;
      
      // 处理块级公式：$$...$$
      content = content.replace(/\$\$([^$]+)\$\$/g, (match, formula) => {
        try {
          return katex.renderToString(formula, {
            throwOnError: false,
            displayMode: true
          });
        } catch (e) {
          return `<span class="formula-error">$${formula}$</span>`;
        }
      });
      
      // 处理行内公式：$...$
      content = content.replace(/\$([^$]+)\$/g, (match, formula) => {
        try {
          return katex.renderToString(formula, {
            throwOnError: false,
            displayMode: false
          });
        } catch (e) {
          return `<span class="formula-error">$${formula}$</span>`;
        }
      });
      
      // 高亮填空位置
      content = content.replace(/_{6}/g, '<span class="blank-highlight">______</span>');
      
      return content;
    },
    
    // 渲染答案预览
    renderAnswerPreview(answer) {
      if (!answer) return '<span class="answer-placeholder">未填写</span>';
      
      let result = answer;
      
      // 处理块级公式
      result = result.replace(/\$\$([^$]+)\$\$/g, (match, formula) => {
        try {
          return katex.renderToString(formula, {
            throwOnError: false,
            displayMode: true
          });
        } catch (e) {
          return `<span class="formula-error">$${formula}$</span>`;
        }
      });
      
      // 处理行内公式
      result = result.replace(/\$([^$]+)\$/g, (match, formula) => {
        try {
          return katex.renderToString(formula, {
            throwOnError: false,
            displayMode: false
          });
        } catch (e) {
          return `<span class="formula-error">$${formula}$</span>`;
        }
      });
      
      return result;
    }
  },
  
  // 组件销毁前销毁编辑器
  beforeDestroy() {
    if (this.editorRef) {
      this.editorRef.destroy();
      this.editorRef = null;
    }
  }
};
</script>

<style scoped>
@import '@wangeditor/editor/dist/css/style.css';

.regular-question-edit-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

/* 页面头部样式 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 0 10px;
}

.header-left h1 {
  margin: 0 0 10px 0;
  font-size: 24px;
  color: #303133;
}

.breadcrumb {
  font-size: 14px;
}

.header-actions {
  display: flex;
  gap: 10px;
}

/* 主内容区样式 */
.main-content {
  padding: 0 10px;
}

.edit-card, .preview-card {
  border-radius: 8px;
  border: 1px solid #ebeef5;
  margin-bottom: 20px;
}

/* 编辑区域样式 */
.edit-section {
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 1px solid #f0f0f0;
}

.edit-section:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.section-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  padding: 0 0 10px 0;
  border-bottom: 2px solid #409eff;
}

.section-header i {
  font-size: 20px;
  color: #409eff;
  margin-right: 10px;
}

.section-header h3 {
  margin: 0;
  font-size: 18px;
  color: #303133;
  font-weight: 600;
}

/* 编辑器样式 */
.rich-text-editor {
  margin-bottom: 20px;
}

.editor-toolbar {
  margin-bottom: 10px;
}

.editor-wrapper {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
}

.editor-tip {
  margin-top: 10px;
  padding: 10px 15px;
  background-color: #f0f9ff;
  border-radius: 4px;
  border-left: 4px solid #409eff;
}

.editor-tip p {
  margin: 5px 0;
  font-size: 13px;
  color: #606266;
}

/* 填空答案样式 */
.blanks-container {
  margin-bottom: 20px;
}

.blank-item {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.blank-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.blank-label {
  font-weight: 600;
  color: #303133;
  font-size: 15px;
}

.blank-input {
  margin-bottom: 10px;
}

.blank-preview {
  margin-top: 10px;
  padding: 10px;
  background-color: #fff;
  border-radius: 4px;
  border: 1px dashed #dcdfe6;
}

.preview-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 5px;
}

.blanks-summary {
  padding: 10px 15px;
  background-color: #f0f9ff;
  border-radius: 4px;
  border-left: 4px solid #67c23a;
}

.blanks-summary p {
  margin: 5px 0;
  font-size: 13px;
  color: #606266;
}

/* 知识点选择样式 */
.selected-knowledge-tags {
  margin-top: 10px;
}

.knowledge-tag {
  margin-right: 8px;
  margin-bottom: 8px;
}

.knowledge-tip {
  margin-top: 10px;
  padding: 8px 12px;
  background-color: #f0f9ff;
  border-radius: 4px;
  font-size: 12px;
  color: #606266;
}

/* 预览区域样式 */
.preview-content {
  padding: 10px 0;
}

.preview-meta {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
}

.meta-item {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.meta-item:last-child {
  margin-bottom: 0;
}

.meta-label {
  min-width: 60px;
  font-weight: 500;
  color: #606266;
  font-size: 14px;
}

.meta-value {
  flex: 1;
}

.knowledge-tag-preview {
  margin-right: 5px;
  margin-bottom: 5px;
}

.preview-header {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #ebeef5;
}

.preview-header i {
  color: #409eff;
  margin-right: 8px;
  font-size: 16px;
}

.preview-header span {
  font-weight: 600;
  color: #303133;
  font-size: 16px;
}

.question-preview-section, .answer-preview-section {
  margin-bottom: 20px;
}

.question-preview {
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
  min-height: 100px;
}

.preview-content-text {
  line-height: 1.8;
  font-size: 15px;
}

.preview-content-text >>> .blank-highlight {
  background-color: #fff3cd;
  color: #856404;
  padding: 2px 6px;
  border-radius: 3px;
  font-weight: bold;
  margin: 0 2px;
}

.preview-content-text >>> .formula-error {
  color: #f56c6c;
  background-color: #fef0f0;
  padding: 2px 4px;
  border-radius: 3px;
  font-family: monospace;
}

.preview-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #c0c4cc;
  height: 100px;
}

.preview-placeholder i {
  font-size: 24px;
  margin-bottom: 10px;
}

.answer-preview {
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
}

.answer-item {
  display: flex;
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 1px dashed #dcdfe6;
}

.answer-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.answer-label {
  min-width: 80px;
  font-weight: 500;
  color: #606266;
  font-size: 14px;
}

.answer-value {
  flex: 1;
  line-height: 1.6;
}

.answer-value >>> .formula-error {
  color: #f56c6c;
  background-color: #fef0f0;
  padding: 2px 4px;
  border-radius: 3px;
  font-family: monospace;
}

.no-answer-tip {
  margin: 20px 0;
}

/* 验证信息样式 */
.validation-info {
  margin-top: 20px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
}

.validation-item {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
  padding: 8px 12px;
  border-radius: 4px;
  background-color: #fff;
  border: 1px solid #ebeef5;
}

.validation-item:last-child {
  margin-bottom: 0;
}

.validation-item i {
  margin-right: 10px;
  font-size: 16px;
}

.validation-item.valid i {
  color: #67c23a;
}

.validation-item:not(.valid) i {
  color: #e6a23c;
}

.validation-item.valid {
  border-color: #c2e7b0;
  background-color: #f0f9eb;
}

/* 公式编辑器样式 */
.formula-tip {
  margin-bottom: 15px;
  padding: 10px 15px;
  background-color: #f0f9ff;
  border-radius: 4px;
  border-left: 4px solid #409eff;
}

.formula-tip p {
  margin: 5px 0;
  font-size: 13px;
  color: #606266;
}

.formula-examples {
  margin-top: 20px;
}

.formula-examples h4 {
  margin: 0 0 10px 0;
  font-size: 14px;
  color: #303133;
}

.examples-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.example-item {
  padding: 8px 12px;
  background-color: #f5f7fa;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  cursor: pointer;
  font-size: 13px;
  text-align: center;
  transition: all 0.3s;
}

.example-item:hover {
  background-color: #ecf5ff;
  border-color: #409eff;
  color: #409eff;
}

/* 加载中遮罩 */
.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}

.loading-content {
  text-align: center;
  background-color: white;
  padding: 40px 60px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.loading-content i {
  font-size: 40px;
  color: #409eff;
  margin-bottom: 20px;
}

.loading-content p {
  margin: 0;
  color: #606266;
  font-size: 16px;
}
</style>

<style>
/* 全局公式样式 */
.katex {
  font-size: 1.1em;
}

.katex-display {
  overflow: auto hidden;
  margin: 1em 0;
  padding: 0.5em 0;
}
</style>