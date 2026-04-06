<template>
  <div class="regular-question-container">
    <div class="header">
      <h1>创建常规填空题</h1>
      <div class="actions">
        <el-button type="primary" @click="saveTemplate">保存模板</el-button>
        <el-button @click="resetForm">重置</el-button>
      </div>
    </div>
    
    <div class="editor-layout">
      <!-- 左侧属性面板 -->
      <div class="properties-panel">
        <div class="panel-header">
          <i class="el-icon-setting"></i>
          <span>题目属性</span>
        </div>
        <el-form label-position="top">
          <el-form-item label="难度等级" class="form-item-enhanced">
            <el-rate 
              v-model="template.difficulty" 
              :max="5" 
              show-text 
              :texts="['简单', '较易', '中等', '较难', '困难']"
            />
          </el-form-item>
          
          <!-- 知识点选择 -->
          <el-form-item label="关联知识点" class="form-item-enhanced">
            <el-popover
              placement="bottom-start"
              width="350"
              trigger="click"
              v-model="knowledgeSelectVisible"
            >
              <!-- 使用自定义渲染的树形选择器 -->
              <div class="knowledge-tree-container">
                <div class="tree-search" v-if="knowledgeFlatList.length > 0">
                  <el-input
                    v-model="knowledgeTreeFilter"
                    placeholder="搜索知识点"
                    prefix-icon="el-icon-search"
                    size="small"
                    clearable
                  />
                </div>
                
                <el-tree
                  ref="knowledgeTree"
                  :data="knowledgeTreeData"
                  :props="knowledgeTreeProps"
                  node-key="id"
                  show-checkbox
                  :default-expand-all="true"
                  :expand-on-click-node="false"
                  :check-strictly="true"
                  :filter-node-method="filterKnowledgeNode"
                  :indent="20"
                  :highlight-current="false"
                  @check="handleTreeCheck"
                >
                  <!-- 使用更简洁的自定义渲染 -->
                  <div slot-scope="{ data }" class="custom-tree-node">
                    <!-- 使用层级图标 -->
                    <i v-if="data.level === 1" class="el-icon-star-on level-icon level-1"></i>
                    <i v-else-if="data.level === 2" class="el-icon-star-off level-icon level-2"></i>
                    <i v-else class="el-icon-star-off level-icon level-3"></i>
                    
                    <!-- 直接显示名称 -->
                    <span class="node-label">{{ data.name }}</span>
                    
                    <!-- 如果有描述，显示描述 -->
                    <span v-if="data.description" class="node-description" :title="data.description">
                      ({{ data.description }})
                    </span>
                  </div>
                </el-tree>
              </div>
              
              <!-- 选择框 -->
              <el-select
                slot="reference"
                v-model="selectedKnowledgeIds"
                multiple
                collapse-tags
                filterable
                remote
                :remote-method="searchKnowledge"
                placeholder="请选择知识点"
                :loading="knowledgeLoading"
                @clear="handleKnowledgeClear"
                clearable
                style="width: 100%"
                popper-class="knowledge-select-popper"
              >
                <el-option
                  v-for="item in filteredKnowledgeOptions"
                  :key="item.id"
                  :label="getKnowledgeDisplayLabel(item)"
                  :value="item.id"
                  style="display: none;"
                />
                <div slot="empty" class="knowledge-empty">
                  {{ knowledgeLoading ? '加载中...' : '暂无数据' }}
                </div>
              </el-select>
            </el-popover>
            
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
                <span v-if="knowledge.level > 1" class="knowledge-level">({{ knowledge.level }}级)</span>
              </el-tag>
            </div>
            
            <div class="knowledge-tip">
              <p><i class="el-icon-info"></i> 可选择任意级别知识点，支持自由组合，最多可选择5个知识点</p>
            </div>
          </el-form-item>
          <el-form-item label="题目标题" class="form-item-enhanced">
            <el-input
              v-model="template.title"
              type="textarea"
              :rows="3"
              placeholder="可输入题目标题（如果不填则自动截取题干的部分内容作为标题信息）"
              maxlength="150"
              show-word-limit
            />
          </el-form-item>
          <el-form-item label="题目备注" class="form-item-enhanced">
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
      
      <!-- 中央编辑区 -->
      <div class="editor-area">
        <div class="panel-header">
          <i class="el-icon-edit"></i>
          <span>题目编辑</span>
        </div>
        <el-form label-position="top">
          <el-form-item label="题目内容（请到下方预览）" class="form-item-enhanced">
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
                  <el-button size="small" @click="showQuickFormula" title="快速插入常用公式">
                    <i class="el-icon-s-operation"></i> 常用公式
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
                  @change="handleChange"
                  style="height: 400px; overflow-y: hidden;"
                />
              </div>
              
              <div class="editor-tip">
                <p><i class="el-icon-info"></i> 提示：</p>
                <p>1. 使用"插入填空"按钮添加"______"，系统会自动识别为填空题的空缺部分</p>
                <p>2. 公式使用LaTeX语法，如 \frac{a}{b} 表示分数，x^{2} 表示x的平方</p>
                <p>3. 在编辑器中公式以原始LaTeX格式显示，预览时会渲染为数学公式</p>
              </div>
            </div>
          </el-form-item>
          
          <!-- 图片上传区域 -->
          <el-form-item label="题目配图（可选）" class="form-item-enhanced">
            <div class="image-upload-section">
              <!-- 添加上传方式提示 -->
              <div class="upload-tips">
                <p><i class="el-icon-info"></i> 支持：点击上传 | 拖拽上传 | 复制图片后粘贴上传</p>
              </div>
              
              <el-upload
                class="image-uploader"
                action="https://gnnuhwr.cloud/api/upload/image"
                :show-file-list="false"
                :before-upload="beforeImageUpload"
                :on-success="handleImageSuccess"
                :on-error="handleImageError"
                drag
                accept=".jpg,.jpeg,.png,.gif,.webp,.bmp"
                :multiple="false"
              >
                <img v-if="template.question_image" :src="template.question_image" class="uploaded-image">
                <div v-else class="uploader-placeholder">
                  <i class="el-icon-upload"></i>
                  <div class="upload-text">点击或拖拽图片到此处上传</div>
                  <div class="upload-tip">支持 JPG、PNG 格式，不超过 2MB</div>
                  <div class="upload-tip">也可在复制图片后直接粘贴</div>
                </div>
              </el-upload>
              
              <div v-if="template.question_image" class="image-actions">
                <el-button size="small" @click="handleImageRemove">
                  <i class="el-icon-delete"></i> 移除图片
                </el-button>
              </div>
            </div>
          </el-form-item>
          
          <!-- 答案设置 -->
          <div class="answer-settings">
            <el-form-item label="填空答案设置" class="form-item-enhanced">
              <div class="blanks-section">
                <div class="blanks-header">
                  <h3>填空答案</h3>
                  <p class="blanks-tip">请在题目内容中插入填空标记"______"，然后在这里设置对应的答案</p>
                </div>
                
                <div v-if="blankCount === 0" class="no-blanks-tip">
                  <el-alert
                    title="未检测到填空"
                    type="warning"
                    description="请在题目内容中插入填空标记'______'，系统会自动检测并显示填空位置"
                    show-icon
                    :closable="false"
                  >
                  </el-alert>
                </div>
                
                <div v-else class="blanks-container">
                  <div v-for="(blank, index) in blanks" :key="index" class="blank-item">
                    <div class="blank-header">
                      <span class="blank-label">填空 {{ index + 1 }}</span>
                      <div class="blank-operations">
                        <!-- <el-button
                          type="primary"
                          size="mini"
                          @click="insertFormulaToBlank(index)"
                          title="添加公式答案"
                        >
                          <i class="el-icon-plus"></i> 公式
                        </el-button> -->
                        <el-tooltip
                          v-if="hasFormula(blank.answer)"
                          content="此填空包含公式"
                          placement="top"
                        >
                          <span class="formula-indicator">
                            <i class="el-icon-s-operation"></i>
                          </span>
                        </el-tooltip>
                      </div>
                    </div>
                    <el-input
                      v-model="blanks[index].answer"
                      type="textarea"
                      :rows="3"
                      placeholder="输入答案内容"
                      @input="updateAnswer"
                      class="blank-input"
                    />
                    <div class="blank-preview" v-if="blanks[index].answer">
                      <div class="preview-label">答案预览：</div>
                      <div class="preview-content" v-html="renderAnswerPreview(blanks[index].answer)"></div>
                    </div>
                  </div>
                  
                  <div class="blanks-summary">
                    <p><i class="el-icon-success"></i> 已检测到 {{ blankCount }} 个填空位置</p>
                    <p>每个填空对应的答案会按顺序保存，确保答案数量与填空数量一致</p>
                  </div>
                </div>
              </div>
            </el-form-item>
          </div>
        </el-form>
      </div>
      
      <!-- 右侧预览区 -->
      <div class="preview-panel">
        <div class="panel-header">
          <i class="el-icon-view"></i>
          <span>题目预览</span>
        </div>
        <div class="preview-panel-content">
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
                <span>题目内容预览</span>
              </div>
              <div class="question-preview">
                <div v-if="template.question_image" class="preview-image">
                  <img :src="template.question_image" alt="题目配图">
                </div>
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
          </div>
          
          <div class="preview-footer">
            <p class="preview-tip"><i class="el-icon-info"></i> 预览将实时更新，确保题目内容和答案正确无误</p>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 公式编辑器弹窗 -->
    <el-dialog 
      :visible.sync="showFormulaDialog" 
      :title="formulaTarget === 'blank' ? '为填空添加公式' : '插入公式'" 
      width="700px"
      custom-class="formula-dialog"
    >
      <div class="formula-editor-container">
        <div class="formula-input-section">
          <div class="formula-tip">
            <p><i class="el-icon-info"></i> 支持LaTeX格式的数学公式，例如：\frac{a}{b} 或 E=mc^2</p>
            <p>在编辑器中公式将以LaTeX源码形式显示，预览时会自动渲染为数学公式</p>
          </div>
          
          <el-tabs v-model="formulaTab" type="border-card" class="formula-tabs">
            <!-- <el-tab-pane label="普通公式" name="normal">
              <el-input
                v-model="formulaText"
                type="textarea"
                :rows="4"
                placeholder="请输入公式，支持LaTeX格式，例如：\frac{a}{b}"
                @keydown.ctrl.enter="insertFormula"
              />
            </el-tab-pane> -->
            <el-tab-pane label="行内公式" name="inline">
              <el-input
                v-model="formulaText"
                type="textarea"
                :rows="2"
                placeholder="行内公式，例如：x^2 + y^2 = z^2"
                @keydown.ctrl.enter="insertInlineFormula"
              />
              <div class="formula-preview" v-if="formulaText">
                <div class="preview-label">行内公式预览：</div>
                <div class="preview-content" v-html="renderInlineFormulaPreview(formulaText)"></div>
              </div>
            </el-tab-pane>
            <el-tab-pane label="块级公式（一行只展示公式）" name="block">
              <el-input
                v-model="formulaText"
                type="textarea"
                :rows="4"
                placeholder="块级公式，例如：\sum_{i=1}^{n} i = \frac{n(n+1)}{2}"
                @keydown.ctrl.enter="insertBlockFormula"
              />
              <div class="formula-preview" v-if="formulaText">
                <div class="preview-label">块级公式预览：</div>
                <div class="preview-content" v-html="renderBlockFormulaPreview(formulaText)"></div>
              </div>
            </el-tab-pane>
          </el-tabs>
          
          <div class="formula-examples">
            <h4>常用公式示例（点击插入）：</h4>
            <div class="examples-grid">
              <div class="example-item" @click="insertExample('\\frac{a}{b}')">分数 $\frac{a}{b}$</div>
              <div class="example-item" @click="insertExample('x^{2} + y^{2} = z^{2}')">平方 $x^2 + y^2 = z^2$</div>
              <div class="example-item" @click="insertExample('\\sqrt{x}')">平方根 $\sqrt{x}$</div>
              <div class="example-item" @click="insertExample('\\sqrt[n]{x}')">n次方根 $\sqrt[n]{x}$</div>
              <div class="example-item" @click="insertExample('\\alpha, \\beta, \\gamma')">希腊字母 $\alpha, \beta, \gamma$</div>
              <div class="example-item" @click="insertExample('\\sum_{i=1}^{n} i')">求和 $\sum_{i=1}^{n} i$</div>
              <div class="example-item" @click="insertExample('\\int_{a}^{b} f(x) dx')">积分 $\int_a^b f(x) dx$</div>
              <div class="example-item" @click="insertExample('\\lim_{x \\to \\infty} f(x)')">极限 $\lim_{x \to \infty} f(x)$</div>
              <div class="example-item" @click="insertExample('\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}')">矩阵 $\begin{pmatrix} a & b \\ c & d \end{pmatrix}$</div>
              <div class="example-item" @click="insertExample('\\begin{cases} x + y = 1 \\\\ x - y = 0 \\end{cases}')">方程组 $\begin{cases} x + y = 1 \\ x - y = 0 \end{cases}$</div>
            </div>
          </div>
        </div>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="showFormulaDialog = false">取消</el-button>
        <!-- <el-button type="primary" @click="insertFormula">插入普通公式</el-button> -->
        <el-button type="success" @click="insertInlineFormula">插入行内公式</el-button>
        <el-button type="warning" @click="insertBlockFormula">插入块级公式</el-button>
      </div>
    </el-dialog>
    
    <!-- 快速公式选择弹窗 -->
    <el-dialog 
      :visible.sync="showQuickFormulaDialog" 
      title="快速插入常用公式" 
      width="600px"
    >
      <div class="quick-formula-container">
        <el-tabs v-model="quickFormulaTab">
          <el-tab-pane label="代数" name="algebra">
            <div class="formula-category">
              <h4>代数公式</h4>
              <div class="formula-list">
                <div class="formula-item" @click="insertQuickFormula('$\\frac{a}{b}$')">分数 $\frac{a}{b}$</div>
                <div class="formula-item" @click="insertQuickFormula('$a^{n}$')">指数 $a^n$</div>
                <div class="formula-item" @click="insertQuickFormula('$\\sqrt{x}$')">平方根 $\sqrt{x}$</div>
                <div class="formula-item" @click="insertQuickFormula('$\\sqrt[n]{x}$')">n次方根 $\sqrt[n]{x}$</div>
              </div>
            </div>
          </el-tab-pane>
          <el-tab-pane label="几何" name="geometry">
            <div class="formula-category">
              <h4>几何公式</h4>
              <div class="formula-list">
                <div class="formula-item" @click="insertQuickFormula('$\\pi r^{2}$')">圆面积 $\pi r^2$</div>
                <div class="formula-item" @click="insertQuickFormula('$2\\pi r$')">圆周长 $2\pi r$</div>
                <div class="formula-item" @click="insertQuickFormula('$\\frac{1}{2}bh$')">三角形面积 $\frac{1}{2}bh$</div>
                <div class="formula-item" @click="insertQuickFormula('$a^{2} + b^{2} = c^{2}$')">勾股定理 $a^2 + b^2 = c^2$</div>
              </div>
            </div>
          </el-tab-pane>
          <el-tab-pane label="微积分" name="calculus">
            <div class="formula-category">
              <h4>微积分公式</h4>
              <div class="formula-list">
                <div class="formula-item" @click="insertQuickFormula('$\\frac{dy}{dx}$')">导数 $\frac{dy}{dx}$</div>
                <div class="formula-item" @click="insertQuickFormula('$\\int f(x) dx$')">积分 $\int f(x) dx$</div>
                <div class="formula-item" @click="insertQuickFormula('$\\lim_{x \\to a} f(x)$')">极限 $\lim_{x \to a} f(x)$</div>
                <div class="formula-item" @click="insertQuickFormula('$\\sum_{i=1}^{n} i$')">求和 $\sum_{i=1}^{n} i$</div>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="showQuickFormulaDialog = false">关闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import katex from 'katex';
import 'katex/dist/katex.min.css';

// 导入知识点API
import { 
  getAllKnowledgePoints,
  getKnowledgePointsFlat3
} from '@/api/knowledge';

export default {
  name: 'RegularFillBlankTemplate',
  components: {
    Editor,
    Toolbar
  },
  data() {
    return {
      // 知识点树形数据
      knowledgeTreeData: [],
      knowledgeTreeProps: {
        children: 'children',
        label: 'name',
        disabled: 'disabled'
      },
      // 知识点搜索关键词
      knowledgeSearchKeyword: '',
      knowledgeTreeFilter: '',
      // 知识点加载状态
      knowledgeLoading: false,
      // 知识选择弹窗显示
      knowledgeSelectVisible: false,
      // 已选知识点ID数组
      selectedKnowledgeIds: [],
      // 已选知识点列表
      selectedKnowledgeList: [],
      // 所有知识点的扁平列表（用于搜索）
      knowledgeFlatList: [],
      // 搜索过滤后的知识点选项
      filteredKnowledgeOptions: [],
      // 树形选择器选中的节点
      treeCheckedNodes: [],
      
      // 题目模板数据
      template: {
        content: '',
        correct_answer: '',
        difficulty: 3,
        knowledge_ids: [],
        knowledge_names: [],
        question_image: '',
        remark: '',
        create_time: new Date(),
        title: ''
      },
      
      // 填空答案设置
      blanks: [],
      
      // 编辑器相关
      editorRef: null,
      mode: 'default',
      showFormulaDialog: false,
      showQuickFormulaDialog: false,
      formulaText: '',
      formulaTab: 'inline', // normal, inline, block
      quickFormulaTab: 'algebra',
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
    // 计算知识点的显示标签
    getKnowledgeDisplayLabel() {
      return (knowledge) => {
        if (!knowledge) return '';
        let label = knowledge.name;
        if (knowledge.level) {
          label += ` (${knowledge.level}级)`;
        }
        if (knowledge.parent_name) {
          label = `${knowledge.parent_name} / ${label}`;
        }
        return label;
      };
    },
    // 计算填空数量
    blankCount() {
      if (!this.template.content) return 0;
      // 统计"______"的数量
      const blankMatches = this.template.content.match(/_{6}/g);
      return blankMatches ? blankMatches.length : 0;
    },
    // 检查是否有答案
    hasAnswers() {
      if (this.blankCount === 0) return false;
      return this.blanks.length > 0 && this.blanks.every(blank => blank.answer && blank.answer.trim());
    }
  },
  watch: {
    // 监听已选知识点ID变化
    selectedKnowledgeIds(newVal) {
      // 更新模板中的知识点ID
      this.template.knowledge_ids = newVal;
      
      // 更新已选知识点列表
      this.updateSelectedKnowledgeList();
      
      // 限制最多选择5个
      if (newVal.length > 5) {
        this.$message.warning('最多只能选择5个知识点');
        this.selectedKnowledgeIds = newVal.slice(0, 5);
        // 更新树形选择器的选中状态
        this.updateTreeCheckedNodes();
      }
    },
    
    knowledgeTreeFilter(val) {
      if (this.$refs.knowledgeTree) {
        this.$refs.knowledgeTree.filter(val);
      }
    },
    
    // 监听题目内容变化，自动检测填空位置
    'template.content': function(newContent) {
      this.updateBlanksFromContent();
    }
  },
  mounted() {
    console.log(this.$store.state.User.uid);
    // 加载知识点数据
    this.fetchKnowledgeData();
    
    // 初始化编辑器
    setTimeout(() => {
      this.initializeBlanks();
    }, 100);

    this.initClipboardListener();
  },
  
  methods: {
    // 加载知识点数据
    async fetchKnowledgeData() {
      this.knowledgeLoading = true;
      try {
        // 获取树形知识点数据
        const response = await getAllKnowledgePoints();
        this.knowledgeTreeData = response.data || [];
        
        // 获取扁平知识点数据用于搜索
        const flatResponse = await getKnowledgePointsFlat3();
        this.knowledgeFlatList = flatResponse.data || [];
        
        // 为扁平列表中的每个知识点添加父级路径信息
        this.knowledgeFlatList.forEach(item => {
          this.addParentPathToItem(item);
        });
        
        // 初始化过滤选项
        this.filteredKnowledgeOptions = [...this.knowledgeFlatList];
        
        console.log('知识点数据加载成功');
      } catch (error) {
        console.error('加载知识点数据失败:', error);
        this.$message.error('加载知识点数据失败');
      } finally {
        this.knowledgeLoading = false;
      }
    },

    // 为知识点添加父级路径信息
    addParentPathToItem(item) {
      if (!item || !item.parent_id) {
        item.parent_name = null;
        item.full_path = item.name;
        return;
      }
      
      // 查找父级知识点
      const findParent = (id) => {
        return this.knowledgeFlatList.find(k => k.id === id);
      };
      
      const parent = findParent(item.parent_id);
      if (parent) {
        item.parent_name = parent.name;
        item.full_path = `${parent.name} / ${item.name}`;
      } else {
        item.parent_name = null;
        item.full_path = item.name;
      }
    },
    
    // 搜索知识点
    searchKnowledge(query) {
      this.knowledgeSearchKeyword = query;
      if (query) {
        this.filteredKnowledgeOptions = this.knowledgeFlatList.filter(item => {
          return item.name.toLowerCase().includes(query.toLowerCase()) ||
                 (item.full_path && item.full_path.toLowerCase().includes(query.toLowerCase())) ||
                 (item.description && item.description.toLowerCase().includes(query.toLowerCase()));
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
      
      // 更新模板中的知识点名称
      this.template.knowledge_names = this.selectedKnowledgeList.map(item => item.name);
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
    
    // 删除已选知识点
    removeKnowledge(knowledgeId) {
      const index = this.selectedKnowledgeIds.indexOf(knowledgeId);
      if (index > -1) {
        this.selectedKnowledgeIds.splice(index, 1);
        
        // 更新树形选择器的选中状态
        this.updateTreeCheckedNodes();
      }
    },
    
    // 清空知识点选择
    handleKnowledgeClear() {
      this.selectedKnowledgeIds = [];
      this.updateTreeCheckedNodes();
    },
    
    // 更新树形选择器的选中状态
    updateTreeCheckedNodes() {
      if (this.$refs.knowledgeTree) {
        this.$refs.knowledgeTree.setCheckedKeys(this.selectedKnowledgeIds);
      }
    },
    
    // 树形节点过滤
    filterKnowledgeNode(value, data) {
      if (!value) return true;
      return data.name.toLowerCase().includes(value.toLowerCase()) ||
             (data.description && data.description.toLowerCase().includes(value.toLowerCase()));
    },
    
    // 树形选择器选中变化
    handleTreeCheck(data, checkedInfo) {
      // 获取当前选中的所有节点
      const checkedNodes = checkedInfo.checkedNodes || [];
      const checkedKeys = checkedNodes.map(node => node.id);
      
      // 更新选中的知识点ID
      this.selectedKnowledgeIds = [...new Set(checkedKeys)];
    },
    
    // 编辑器创建回调
    handleCreated(editor) {
      this.editorRef = editor;
      console.log('Editor created:', editor);
      
      // 监听粘贴事件，自动处理LaTeX公式
      editor.getEditableContainer().addEventListener('paste', (e) => {
        // 可以在这里添加粘贴时的公式处理逻辑
        console.log('Editor paste event:', e);
      });
    },
    
    // 编辑器内容变化回调
    handleChange(editor) {
      console.log('Content changed:', editor.getHtml());
    },
    
    // 初始化填空数组
    initializeBlanks() {
      this.updateBlanksFromContent();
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
        
        // 构建答案字符串数组
        const answers = this.blanks.map(blank => blank.answer);

        // 获取用户ID
        const uid = this.$store.state.User.uid;
        if (!uid) {
          this.$message.error('用户未登录');
          return;
        }

        // 构建提交数据
        const formData = {
          content: this.template.content,
          correct_answer: answers, // 直接传递数组，Ninja会自动处理
          difficulty: this.template.difficulty,
          knowledge_ids: this.selectedKnowledgeIds,
          knowledge_names: this.template.knowledge_names,
          question_image: this.template.question_image || '',
          remark: this.template.remark || '',
          title: this.template.title
        };
        
        console.log('Saving template:', formData);
        // 调用API接口
        const response = await this.$axios.post('/blank-normal/save', formData, {
          params: { uid }, // 将uid作为查询参数传递
          // 或者使用请求头传递uid
          // headers: { 'X-User-ID': uid }
        });
        
        if (response.status === 201) {
          this.$message.success('题目模板保存成功');
          this.$notify({
            title: '保存成功',
            message: '常规填空题模板已成功保存',
            type: 'success',
            duration: 3000
          });
          
          // 可选：保存成功后重置表单
          this.resetForm();
          
          // 可选：跳转到模板列表页
          // this.$router.push('/question-templates');
        } else {
          this.$message.error('保存失败');
        }
        
      } catch (error) {
        console.error('保存失败:', error);
        
        // 从错误响应中获取详细错误信息
        let errorMessage = '保存失败';
        if (error.response && error.response.data) {
          if (typeof error.response.data === 'string') {
            errorMessage = error.response.data;
          } else if (error.response.data.detail) {
            errorMessage = error.response.data.detail;
            
            // 如果有字段错误，显示具体字段错误
            if (error.response.data.field_errors) {
              const fieldErrors = Object.values(error.response.data.field_errors).flat();
              errorMessage += ': ' + fieldErrors.join(', ');
            }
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
        correct_answer: '',
        difficulty: 3,
        knowledge_ids: [],
        knowledge_names: [],
        question_image: '',
        remark: '',
        create_time: new Date()
      };
      this.selectedKnowledgeIds = [];
      this.selectedKnowledgeList = [];
      this.blanks = [];
      this.formulaText = '';
      this.formulaTab = 'normal';
      
      // 重置编辑器内容
      if (this.editorRef) {
        this.editorRef.setHtml('');
      }
      
      // 重置树形选择器
      if (this.$refs.knowledgeTree) {
        this.$refs.knowledgeTree.setCheckedKeys([]);
      }
      
      this.$message.success('表单已重置');
    },
    
    // 插入填空
    insertBlank() {
      this.insertText('______');
    },
    
    // 插入文本
    insertText(text) {
      if (this.editorRef) {
        this.editorRef.focus();
        this.editorRef.insertText(text);
        // this.editorRef.focus();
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
    
    // 显示快速公式选择
    showQuickFormula() {
      this.showQuickFormulaDialog = true;
    },
    
    // 插入快速公式
    insertQuickFormula(formula) {
      this.insertText(formula);
      this.showQuickFormulaDialog = false;
    },
    
    // 为填空添加公式
    // insertFormulaToBlank(index) {
    //   this.formulaTarget = 'blank';
    //   this.formulaTargetIndex = index;
    //   this.formulaText = '';
    //   this.formulaTab = 'normal';
    //   this.showFormulaDialog = true;
    // },
    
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
    
    // 插入行内公式
    insertInlineFormula() {
      if (!this.formulaText.trim()) {
        this.$message.warning('请输入公式内容');
        return;
      }
      
      if (this.formulaTarget === 'editor') {
        this.insertText(`$${this.formulaText}$`);
      } else if (this.formulaTarget === 'blank' && this.formulaTargetIndex >= 0) {
        const currentAnswer = this.blanks[this.formulaTargetIndex].answer;
        this.blanks[this.formulaTargetIndex].answer = currentAnswer + `$${this.formulaText}$`;
        this.updateAnswer();
      }
      
      this.showFormulaDialog = false;
      this.formulaText = '';
    },
    
    // 插入块级公式
    insertBlockFormula() {
      if (!this.formulaText.trim()) {
        this.$message.warning('请输入公式内容');
        return;
      }
      
      if (this.formulaTarget === 'editor') {
        this.insertText(`\n$$${this.formulaText}$$\n`);
      } else if (this.formulaTarget === 'blank' && this.formulaTargetIndex >= 0) {
        const currentAnswer = this.blanks[this.formulaTargetIndex].answer;
        this.blanks[this.formulaTargetIndex].answer = currentAnswer + `\n$$${this.formulaText}$$\n`;
        this.updateAnswer();
      }
      
      this.showFormulaDialog = false;
      this.formulaText = '';
    },
    
    // 插入公式示例
    insertExample(example) {
      this.formulaText = example;
    },
    
    // 更新答案
    updateAnswer() {
      // 构建答案数组
      const answers = this.blanks.map(blank => blank.answer);
      this.template.correct_answer = JSON.stringify(answers);
    },
    
    // 检查文本是否包含公式
    hasFormula(text) {
      if (!text) return false;
      // 检查是否包含LaTeX公式语法
      const formulaPattern = /\\[a-zA-Z]+\{.*?\}|\\[a-zA-Z]+|\^\{[^}]*\}|_[a-zA-Z0-9]|\\frac\{[^}]*\}\{[^}]*\}/;
      return formulaPattern.test(text);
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
          console.error('公式渲染错误:', e);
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
          console.error('公式渲染错误:', e);
          return `<span class="formula-error">$${formula}$</span>`;
        }
      });
      
      // 高亮填空位置
      content = content.replace(/_{6}/g, '<span class="blank-highlight">______</span>');
      
      return content;
    },
    
    // 渲染行内公式预览
    renderInlineFormulaPreview(formula) {
      try {
        return katex.renderToString(formula, {
          throwOnError: false,
          displayMode: false
        });
      } catch (e) {
        console.error('公式渲染错误:', e);
        return `<span class="formula-error">$${formula}$</span>`;
      }
    },
    
    // 渲染块级公式预览
    renderBlockFormulaPreview(formula) {
      try {
        return katex.renderToString(formula, {
          throwOnError: false,
          displayMode: true
        });
      } catch (e) {
        console.error('公式渲染错误:', e);
        return `<span class="formula-error">$${formula}$$</span>`;
      }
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
          console.error('公式渲染错误:', e);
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
          console.error('公式渲染错误:', e);
          return `<span class="formula-error">$${formula}$</span>`;
        }
      });
      
      return result;
    },
    
    // 图片上传前的验证
    beforeImageUpload(file) {
      return new Promise((resolve, reject) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
          this.$message.error('只支持 JPG、PNG、GIF、WEBP 格式的图片');
          reject(new Error('文件格式不支持'));
          return;
        }
        
        const maxSize = 2 * 1024 * 1024; // 2MB
        if (file.size > maxSize) {
          this.$message.error('图片大小不能超过 2MB');
          reject(new Error('文件大小超过限制'));
          return;
        }
        
        resolve(false); // 返回 false 阻止自动上传
      });
    },
    
    // 上传成功回调
    handleImageSuccess(response, file) {
      console.log('图片上传成功回调:', response);
      
      // 后端返回格式 { url: '图片地址', filename: '文件名', size: 文件大小 }
      if (response && response.url) {
        this.template.question_image = response.url;
        this.$message.success('图片上传成功');
      } else {
        console.error('上传响应格式异常:', response);
        this.$message.error('上传失败：无法获取图片URL');
      }
    },
    
    // 上传失败回调
    handleImageError(error, file, fileList) {
      console.error('图片上传失败回调:', error);
    },
    
    // 移除图片
    handleImageRemove() {
      this.$axios.post(`/upload/delImg?image_url=${this.template.question_image}`);
      this.template.question_image = '';
      this.$message({
        message: '已移除图片',
        type: 'info',
        duration: 2000
      });
    },

    // 初始化剪贴板监听
    initClipboardListener() {
      // 监听整个页面的粘贴事件
      document.addEventListener('paste', this.handlePasteEvent);
    },

    // 移除剪贴板监听
    removeClipboardListener() {
      document.removeEventListener('paste', this.handlePasteEvent);
    },

    // 处理剪贴板粘贴事件
    async handlePasteEvent(event) {
      try {
        // 检查是否有图片数据
        const clipboardData = event.clipboardData || window.clipboardData;
        if (!clipboardData) return;
        
        const items = clipboardData.items;
        let hasImage = false;
        
        // 遍历剪贴板项，查找图片
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf('image') !== -1) {
            hasImage = true;
            
            // 获取图片文件
            const file = items[i].getAsFile();
            if (file) {
              // 验证图片
              const isValid = await this.validatePastedImage(file);
              if (isValid) {
                // 上传图片
                await this.uploadPastedImage(file);
                event.preventDefault(); // 阻止默认粘贴行为
                return;
              }
            }
            break;
          }
        }
        
        // 如果剪贴板中有文字，不要阻止默认行为
        if (!hasImage) {
          return;
        }
        
      } catch (error) {
        console.error('处理剪贴板粘贴失败:', error);
        this.$message.error('粘贴图片失败: ' + error.message);
      }
    },

    // 验证粘贴的图片
    validatePastedImage(file) {
      return new Promise((resolve, reject) => {
        // 验证文件类型
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
          this.$message.error('只支持 JPG、PNG、GIF、WEBP 格式的图片');
          reject(new Error('文件格式不支持'));
          return;
        }
        
        // 验证文件大小
        const maxSize = 2 * 1024 * 1024; // 2MB
        if (file.size > maxSize) {
          this.$message.error('图片大小不能超过 2MB');
          reject(new Error('文件大小超过限制'));
          return;
        }
        
        resolve(true);
      });
    },

    // 上传粘贴的图片
    async uploadPastedImage(file) {
      try {
        // 显示上传提示
        this.$message({
          message: '正在上传粘贴的图片...',
          type: 'info',
          duration: 3000
        });
        
        // 创建FormData
        const formData = new FormData();
        formData.append('file', file);
        
        // 使用与el-upload相同的上传接口
        const response = await this.$axios.post('https://gnnuhwr.cloud/api/upload/image', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        
        if (response && response.data && response.data.url) {
          // 设置图片URL
          this.template.question_image = response.data.url;
          this.$message.success('图片上传成功！');
          
          // 显示成功通知
          this.$notify({
            title: '上传成功',
            message: '已成功从剪切板上传图片',
            type: 'success',
            duration: 3000
          });
        } else {
          throw new Error('无法获取图片URL');
        }
        
      } catch (error) {
        console.error('上传粘贴图片失败:', error);
        this.$message.error('上传失败: ' + (error.response?.data?.message || error.message));
      }
    },
  },
  
  // 组件销毁前销毁编辑器
  beforeDestroy() {
    if (this.editorRef) {
      this.editorRef.destroy();
      this.editorRef = null;
    }

    // 移除剪贴板监听
    this.removeClipboardListener();
  },
};
</script>

<style scoped>
@import '@wangeditor/editor/dist/css/style.css';

.regular-question-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 20px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.header h1 {
  font-size: 24px;
  color: #303133;
  margin: 0;
  font-weight: 600;
}

.actions {
  display: flex;
  gap: 10px;
}

.editor-layout {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  height: auto;
}

.properties-panel,
.editor-area,
.preview-panel {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  margin-bottom: 20px;
}

.panel-header {
  padding: 18px 20px;
  background: linear-gradient(135deg, #409EFF 0%, #337ecc 100%);
  color: white;
  font-size: 16px;
  font-weight: bold;
  display: flex;
  align-items: center;
  border-radius: 8px 8px 0 0;
}

.panel-header i {
  margin-right: 8px;
  font-size: 18px;
}

.properties-panel {
  flex: 1 1 320px;
  min-width: 300px;
}

.editor-area {
  flex: 2 1 600px;
  min-width: 500px;
}

.preview-panel {
  flex: 1 1 400px;
  min-width: 350px;
}

.preview-panel-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.el-form {
  padding: 20px;
  flex: 1;
  overflow-y: auto;
}

.form-item-enhanced {
  margin-bottom: 25px;
}

.form-item-enhanced >>> .el-form-item__label {
  font-weight: 600;
  color: #606266;
  padding-bottom: 8px;
  font-size: 14px;
}

/* 富文本编辑器样式 */
.rich-text-editor {
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  overflow: hidden;
  transition: all 0.3s ease;
}

.rich-text-editor:hover {
  border-color: #c0c4cc;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.rich-text-editor:focus-within {
  border-color: #409EFF;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.editor-toolbar {
  padding: 10px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #dcdfe6;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.editor-wrapper {
  border: none;
}

.editor-tip {
  padding: 10px 15px;
  background-color: #f8f9fa;
  border-top: 1px solid #ebeef5;
  font-size: 12px;
  color: #909399;
}

.editor-tip p {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: -10px;
}

/* 图片上传样式 */
.image-upload-section {
  margin-top: 10px;
  position: relative;
}

.image-uploader {
  width: 100%;
  max-width: 400px;
  height: 250px; /* 稍微增加高度以适应拖拽区域 */
  position: relative;
}

/* 拖拽上传区域样式 */
.image-uploader >>> .el-upload {
  width: 100%;
  height: 100%;
  display: block;
}

.image-uploader >>> .el-upload-dragger {
  width: 100%;
  height: 100%;
  border: 2px dashed #dcdfe6;
  border-radius: 8px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #fafafa;
  box-sizing: border-box;
}

.image-uploader >>> .el-upload-dragger:hover {
  border-color: #409EFF;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.1);
}

.image-uploader >>> .el-upload-dragger.is-dragover {
  border-color: #67C23A;
  background-color: rgba(103, 194, 58, 0.05);
  animation: pulse 1.5s infinite;
}

.image-uploader:hover {
  border-color: #409EFF;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.1);
}

@keyframes pulse {
  0% {
    border-color: #67C23A;
    box-shadow: 0 0 0 0 rgba(103, 194, 58, 0.2);
  }
  50% {
    border-color: #67C23A;
    box-shadow: 0 0 0 10px rgba(103, 194, 58, 0);
  }
  100% {
    border-color: #67C23A;
    box-shadow: 0 0 0 0 rgba(103, 194, 58, 0);
  }
}

.uploaded-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 6px;
  max-height: 100%;
}

.uploader-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #8c939d;
  gap: 12px;
  padding: 20px;
  text-align: center;
  box-sizing: border-box;
}

.uploader-placeholder i {
  font-size: 48px;
  color: #c0c4cc;
  transition: all 0.3s ease;
}

.image-uploader:hover .uploader-placeholder i {
  color: #409EFF;
  transform: scale(1.1);
}

.upload-text {
  font-size: 16px;
  font-weight: 500;
  color: #606266;
  margin-bottom: 5px;
}

.upload-tip {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

.image-actions {
  margin-top: 15px;
  text-align: center;
}

/* 上传进度条样式 */
.upload-progress {
  margin-top: 15px;
  max-width: 400px;
}

.upload-progress >>> .el-progress-bar {
  padding-right: 70px;
}

.progress-text {
  font-size: 12px;
  color: #606266;
  margin-top: 5px;
  text-align: center;
}

/* 答案设置样式 */
.answer-settings {
  margin-top: 25px;
}

.blanks-section {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 20px;
  border: 1px solid #ebeef5;
}

.blanks-header {
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #dcdfe6;
}

.blanks-header h3 {
  margin: 0 0 8px 0;
  color: #303133;
  font-size: 16px;
}

.blanks-tip {
  margin: 0;
  font-size: 13px;
  color: #909399;
  line-height: 1.5;
}

.no-blanks-tip {
  margin: 20px 0;
}

.blanks-container {
  margin-top: 20px;
}

.blank-item {
  margin-bottom: 20px;
  padding: 20px;
  background: white;
  border-radius: 8px;
  border: 1px solid #ebeef5;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

.blank-item:hover {
  border-color: #409EFF;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.1);
}

.blank-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.blank-label {
  font-weight: 600;
  color: #409EFF;
  font-size: 15px;
  display: flex;
  align-items: center;
  gap: 5px;
}

.blank-label::before {
  content: "○";
  color: #409EFF;
  font-size: 12px;
}

.blank-operations {
  display: flex;
  align-items: center;
  gap: 10px;
}

.formula-indicator {
  color: #E6A23C;
  font-size: 16px;
  cursor: pointer;
}

.blank-input {
  margin-bottom: 15px;
}

.blank-preview {
  background: #f0f9ff;
  border-radius: 6px;
  padding: 12px;
  border: 1px solid #b3e0ff;
}

.preview-label {
  font-size: 12px;
  color: #409EFF;
  font-weight: 500;
  margin-bottom: 5px;
}

.preview-content {
  font-size: 14px;
  line-height: 1.6;
  color: #303133;
}

.blanks-summary {
  margin-top: 20px;
  padding: 15px;
  background: #f0f9eb;
  border-radius: 6px;
  border: 1px solid #c2e7b0;
}

.blanks-summary p {
  margin: 5px 0;
  font-size: 13px;
  color: #67c23a;
  display: flex;
  align-items: center;
  gap: 5px;
}

.blanks-summary p:last-child {
  color: #909399;
  font-size: 12px;
}

/* 预览面板样式 */
.preview-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.preview-meta {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
  border: 1px solid #ebeef5;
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
  font-weight: 600;
  color: #606266;
  min-width: 60px;
  font-size: 13px;
}

.meta-value {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}

.knowledge-tag-preview {
  margin: 2px 4px 2px 0;
  font-size: 12px;
}

.question-preview-section,
.answer-preview-section {
  background: white;
  border-radius: 8px;
  padding: 0;
  border: 1px solid #ebeef5;
  margin-bottom: 20px;
  overflow: hidden;
}

.question-preview-section .preview-header,
.answer-preview-section .preview-header {
  padding: 15px 20px;
  background: #f8f9fa;
  border-bottom: 1px solid #ebeef5;
  display: flex;
  align-items: center;
  font-weight: 600;
  color: #303133;
}

.question-preview-section .preview-header i,
.answer-preview-section .preview-header i {
  margin-right: 8px;
  color: #409EFF;
  font-size: 16px;
}
.question-preview {
  padding: 20px;
  min-height: 200px;
}

.preview-content-text {
  font-size: 16px;
  line-height: 1.8;
  color: #303133;
}

.preview-content-text >>> .blank-highlight {
  background-color: #fff2cc;
  padding: 2px 8px;
  border-radius: 4px;
  font-family: monospace;
  color: #b38c00;
  border: 2px solid #ffd966;
  font-weight: bold;
  display: inline-block;
  margin: 0 4px;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { background-color: #fff2cc; }
  50% { background-color: #ffe699; }
  100% { background-color: #fff2cc; }
}

.preview-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #c0c4cc;
  gap: 10px;
}

.preview-placeholder i {
  font-size: 48px;
}

.preview-placeholder p {
  margin: 0;
  font-size: 16px;
  color: #909399;
}

.preview-image {
  margin-bottom: 20px;
  text-align: center;
}

.preview-image img {
  max-width: 100%;
  max-height: 200px;
  border-radius: 6px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  border: 1px solid #ebeef5;
}

.answer-preview {
  padding: 20px;
}

.answer-item {
  margin-bottom: 15px;
  padding: 12px 15px;
  background: #f0f9eb;
  border-radius: 6px;
  border: 1px solid #c2e7b0;
  display: flex;
  align-items: center;
}

.answer-item:last-child {
  margin-bottom: 0;
}

.answer-label {
  font-weight: 600;
  color: #67c23a;
  min-width: 80px;
  font-size: 14px;
}

.answer-value {
  flex: 1;
  font-size: 15px;
  color: #303133;
  word-break: break-word;
}

.answer-value >>> .katex {
  font-size: 1.1em;
}

.no-answer-tip {
  margin: 20px 0;
}

.preview-footer {
  padding: 15px 20px;
  border-top: 1px solid #ebeef5;
  background: #f8f9fa;
  text-align: center;
}

.preview-tip {
  margin: 0;
  font-size: 12px;
  color: #909399;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

/* 公式编辑器弹窗样式 */
.formula-dialog .el-dialog__body {
  padding: 20px;
}

.formula-dialog .el-dialog__footer {
  padding: 15px 20px;
  border-top: 1px solid #ebeef5;
}

.formula-editor-container {
  width: 100%;
}

.formula-tip {
  margin-bottom: 15px;
  padding: 10px;
  background: #f0f9ff;
  border-radius: 6px;
  border: 1px solid #b3e0ff;
  font-size: 13px;
  color: #409EFF;
}

.formula-tip p {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 5px;
}

.formula-examples {
  margin-top: 20px;
}

.formula-examples h4 {
  margin: 0 0 10px 0;
  color: #606266;
  font-size: 14px;
}

.examples-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-top: 10px;
}

.example-item {
  padding: 8px 12px;
  background: #f5f7fa;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  font-family: 'Times New Roman', serif;
  font-size: 14px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
}

.example-item:hover {
  background: #409EFF;
  color: white;
  border-color: #409EFF;
  transform: translateY(-2px);
}

/* LaTeX公式样式 */
.preview-content-text >>> .katex {
  font-size: 1.1em;
}

.formula-error {
  background-color: #f8d7da;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: monospace;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

.answer-placeholder {
  color: #c0c4cc;
  font-style: italic;
  font-size: 13px;
}

/* 知识树样式 */
.knowledge-tree-container {
  max-height: 300px;
  overflow-y: auto;
}

.tree-search {
  padding: 8px;
  border-bottom: 1px solid #ebeef5;
}

.custom-tree-node {
  display: flex;
  align-items: center;
  padding: 5px 0;
  width: 100%;
}

.level-icon {
  margin-right: 5px;
  font-size: 14px;
}

.level-1 {
  color: #409EFF;
}

.level-2 {
  color: #67C23A;
}

.level-3 {
  color: #E6A23C;
}

.node-label {
  font-size: 14px;
  font-weight: 500;
}

.node-description {
  font-size: 12px;
  color: #909399;
  margin-left: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 150px;
}

.selected-knowledge-tags {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.knowledge-tag {
  margin: 2px 4px 2px 0;
}

.knowledge-level {
  font-size: 12px;
  opacity: 0.8;
  margin-left: 2px;
}

.knowledge-tip {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

.knowledge-tip i {
  margin-right: 4px;
  color: #409EFF;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .editor-layout {
    gap: 15px;
  }
  
  .properties-panel,
  .preview-panel {
    flex: 1 1 50%;
    min-width: 280px;
  }
  
  .editor-area {
    flex: 1 1 100%;
    order: 3;
  }
}

@media (max-width: 992px) {
  .header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .actions {
    width: 100%;
    justify-content: flex-end;
  }
  
  .editor-layout {
    gap: 15px;
  }
  
  .properties-panel,
  .preview-panel {
    flex: 1 1 100%;
    min-width: 100%;
  }
  
  .editor-area {
    order: 2;
  }
  
  .preview-panel {
    order: 3;
  }
}

@media (max-width: 768px) {
  .regular-question-container {
    padding: 15px;
  }
  
  .header h1 {
    font-size: 20px;
  }
  
  .panel-header {
    padding: 12px 15px;
    font-size: 15px;
  }
  
  .el-form {
    padding: 15px;
  }
  
  .form-item-enhanced {
    margin-bottom: 20px;
  }
  
  .image-uploader {
    height: 150px;
  }
  
  .examples-grid {
    grid-template-columns: 1fr;
  }
}

/* 上传提示样式 */
.upload-tips {
  margin-bottom: 10px;
  padding: 8px 12px;
  background-color: #f0f9ff;
  border-radius: 4px;
  border-left: 4px solid #409EFF;
  font-size: 12px;
  color: #606266;
}

.upload-tips p {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 5px;
}

.upload-tips i {
  color: #409EFF;
  font-size: 14px;
}

/* 全局粘贴区域样式 */
.paste-area-hint {
  position: fixed;
  bottom: 20px;
  right: 20px;
  background: rgba(64, 158, 255, 0.9);
  color: white;
  padding: 10px 15px;
  border-radius: 8px;
  font-size: 12px;
  z-index: 9999;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  animation: fadeInUp 0.5s ease-out;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>