<template>
  <div class="random-question-container">
    <div class="actions">
      <el-dropdown @command="handleSaveCommand">
        <el-button type="primary">
          <i class="el-icon-document-checked"></i> 保存
          <i class="el-icon-arrow-down el-icon--right"></i>
        </el-button>
        <el-dropdown-menu slot="dropdown">
          <el-dropdown-item command="draft">
            <i class="el-icon-document"></i> 保存为草稿
            <span class="status-hint status-draft">可暂存不完整题目</span>
          </el-dropdown-item>
          <el-dropdown-item command="published">
            <i class="el-icon-check"></i> 发布题目
            <span class="status-hint status-published">完整验证后发布</span>
          </el-dropdown-item>
        </el-dropdown-menu>
      </el-dropdown>
      <el-button @click="resetForm">重置</el-button>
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
          <!-- 参数设置组件 -->
          <div class="parameter-settings">
            <div class="parameter-header">
              <h3><i class="el-icon-connection"></i> 参数规则设置</h3>
              <el-button type="primary" size="small" @click="addParameter">
                <i class="el-icon-plus"></i> 添加参数
              </el-button>
            </div>
            
            <div v-if="template.parameter_rules.length === 0" class="empty-tip">
              <el-empty description="暂无参数规则" :image-size="80">
                <p>请添加参数并设置范围</p>
              </el-empty>
            </div>
            
            <el-table 
              v-else
              :data="template.parameter_rules" 
              border 
              style="width: 100%"
              class="parameter-table"
            >
              <el-table-column label="参数名" width="160">
                <template slot-scope="{ row }">
                  <el-input 
                    v-model="row.name" 
                    placeholder="如: m, v" 
                    size="small"
                    @change="validateParameterName(row, $index)"
                  />
                </template>
              </el-table-column>
              
              <el-table-column label="最小值" width="160">
                <template slot-scope="{ row }">
                  <el-input-number 
                    v-model="row.min" 
                    :step="0.1" 
                    size="small"
                    controls-position="right"
                  />
                </template>
              </el-table-column>
              
              <el-table-column label="最大值" width="160">
                <template slot-scope="{ row }">
                  <el-input-number 
                    v-model="row.max" 
                    :step="0.1" 
                    size="small"
                    controls-position="right"
                  />
                </template>
              </el-table-column>
              
              <el-table-column label="步长" width="160">
                <template slot-scope="{ row }">
                  <el-input-number 
                    v-model="row.step" 
                    :step="0.01" 
                    :min="0.01" 
                    size="small"
                    controls-position="right"
                  />
                </template>
              </el-table-column>
              
              <el-table-column label="操作" width="80">
                <template slot-scope="{ $index }">
                  <el-button 
                    type="danger" 
                    icon="el-icon-delete" 
                    circle 
                    size="small"
                    @click="removeParameter($index)"
                  />
                </template>
              </el-table-column>
            </el-table>
            
            <div class="usage-tip">
              <p><i class="el-icon-info"></i> 使用提示：</p>
              <p>1. 在题目内容中使用 <code v-pre>{{参数名}}</code> 格式插入参数占位符</p>
              <p>2. 例如：质量为 <code v-pre>{{m}}</code> kg 的物体</p>
              <p>3. 在正确答案计算公式中直接使用参数名进行计算</p>
              <p>4. <strong>特别注意：</strong>如果公式中包含除法，请确保参数范围不会产生0作为分母的情况</p>
              <p>5. <strong>草稿功能：</strong>可以先"保存草稿"，稍后继续编辑；"发布题目"会进行完整验证</p>
            </div>
          </div>
          
          <el-form-item label="题目内容（请到下方预览）" class="form-item-enhanced">
            <!-- 富文本编辑器 -->
            <div class="rich-text-editor">
              <div class="editor-toolbar">
                <el-button-group>
                  <el-button 
                    size="small" 
                    @click="insertParameter" 
                    title="插入参数占位符"
                  >
                    <i class="el-icon-connection"></i> 插入参数
                  </el-button>
                  <el-button 
                    size="small" 
                    @click="insertBlank" 
                    title="插入填空"
                  >
                    <i class="el-icon-edit-outline"></i> 插入填空
                  </el-button>
                  <el-button 
                    size="small" 
                    @click="showFormulaEditor" 
                    title="插入公式"
                  >
                    <i class="el-icon-s-operation"></i> 插入公式
                  </el-button>
                  <el-button 
                    size="small" 
                    @click="showQuickFormula" 
                    title="快速插入常用公式"
                  >
                    <i class="el-icon-collection"></i> 常用公式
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
                  :value="template.template_content"
                  @onCreated="handleCreated"
                  @onChange="handleEditorChange"
                  style="height: 400px; overflow-y: hidden;"
                />
              </div>
              
              <div class="editor-tip">
                <p><i class="el-icon-info"></i> 提示：</p>
                <p>1. 使用"插入参数"按钮添加参数占位符，如 <code v-pre>{{m}}</code></p>
                <p>2. 使用"插入填空"按钮添加填空位置，如 <code>______</code></p>
                <p>3. 公式使用LaTeX语法，在预览时会自动渲染</p>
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
                  <h3>填空答案公式</h3>
                  <p class="blanks-tip">系统已检测到 {{ blankCount }} 个填空位置，请为每个填空设置Python计算公式
                    <el-button style="margin-left: 20px;"
                      size="small" 
                      @click="showFunctionHelp" 
                      title="数学函数帮助"
                      type="success"
                    >
                    <i class="el-icon-question"></i> 函数帮助
                  </el-button>
                  </p>
                </div>
                
                <div v-if="blankCount === 0" class="no-blanks-tip">
                  <el-alert
                    title="未检测到填空"
                    type="warning"
                    description="请在题目内容中插入填空标记'______'，系统会自动检测并显示填空位置"
                    show-icon
                    :closable="false"
                  />
                </div>
                
                <div v-else class="blanks-container">
                  <!-- 输入提示 -->
                  <!-- <div class="input-hint">
                    <el-alert
                      title="输入提示"
                      type="info"
                      :closable="false"
                      show-icon
                      size="small"
                    >
                      <div slot="default">
                        <p>1. 请使用<strong>半角字符</strong>（英文输入法状态）</p>
                        <p>2. 支持函数：sqrt(), sin(), cos(), tan(), log(), exp(), abs(), pow(), round(), floor(), ceil(), degrees(), radians()</p>
                        <p>3. 注意：<strong>不要加 math. 前缀</strong>，直接使用函数名，例如 sqrt(2*a)</p>
                        <p>4. 可用常量：<code>pi</code> (π), <code>e</code> (自然常数)</p>
                        <p>5. 可用参数：<code v-for="param in template.parameter_rules" :key="param.name" class="param-tag">{{ param.name }}</code></p>
                      </div>
                    </el-alert>
                  </div> -->
                  
                  <div v-for="(blank, index) in blanks" :key="index" class="blank-item">
                    <div class="blank-header">
                      <span class="blank-label">填空 {{ index + 1 }}</span>
                      <div v-if="blank.errors && blank.errors.length > 0" class="formula-error">
                        <i class="el-icon-warning"></i> {{ blank.errors[0] }}
                      </div>
                    </div>
                    
                    <div class="formula-editor">
                      <el-input
                        v-model="blanks[index].formula"
                        type="textarea"
                        :rows="3"
                        placeholder="输入Python计算公式，例如：0.5 * m * v**2，如有疑问请查看函数帮助"
                        @input="handleFormulaInput(index)"
                        @blur="handleFormulaBlur(index)"
                        :class="{'has-error': blank.errors && blank.errors.length > 0}"
                        class="formula-input"
                      />
                      
                      <div class="formula-tip">
                        <p><i class="el-icon-info"></i> 提示：可以使用已定义的参数进行计算，支持Python数学运算</p>
                        <p>可用参数：<code v-for="param in template.parameter_rules" :key="param.name" class="param-tag">{{ param.name }}</code></p>
                      </div>
                    </div>
                    
                    <div class="blank-preview" v-if="blanks[index].formula && previewData.parameters">
                      <div class="preview-label">答案预览：</div>
                      <div class="preview-content">
                        <span v-if="answerResults[index]" class="answer-value">{{ answerResults[index] }}</span>
                        <span v-else class="answer-error">公式计算错误或未填写完整，请检查公式语法或所有空均填写完全</span>
                      </div>
                      <!-- Infinity/NAN警告 -->
                      <div v-if="hasInfinityWarning[index]" class="infinity-warning">
                        <i class="el-icon-warning"></i> 
                        检测到可能的分母为0情况，当前参数会导致计算结果为 {{ answerResults[index] }}。请调整参数范围避免0作为分母。
                      </div>
                    </div>
                  </div>
                  
                  <div class="blanks-summary">
                    <p><i class="el-icon-success"></i> 已检测到 {{ blankCount }} 个填空位置</p>
                    <p>每个填空的答案会通过对应的Python公式计算得出，确保公式中使用的参数都已定义</p>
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
            <!-- 刷新预览按钮 -->
            <div class="preview-actions">
              <el-button type="primary" size="small" @click="refreshPreview">
                <i class="el-icon-refresh"></i> 刷新预览
              </el-button>
              <span class="preview-tip">每次刷新会生成新的随机参数</span>
            </div>
            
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
            
            <!-- 参数预览 -->
            <div v-if="template.parameter_rules.length > 0" class="parameters-preview">
              <div class="preview-header">
                <i class="el-icon-data-analysis"></i>
                <span>当前参数值</span>
              </div>
              <div class="parameters-grid">
                <div v-for="(value, key) in previewData.parameters" :key="key" class="parameter-item">
                  <span class="param-name">{{ key }}</span>
                  <span class="param-value">{{ value }}</span>
                </div>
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
                <div v-if="template.template_content" v-html="renderPreviewContent()" class="preview-content-text"></div>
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
                  <span class="answer-value">
                    <span v-if="answerResults[index]" class="answer-value-text">{{ answerResults[index] }}</span>
                    <span v-else class="answer-error">计算错误</span>
                  </span>
                </div>
                <!-- Infinity警告 -->
                <div v-if="hasInfinityWarning.includes(true)" class="infinity-alert">
                  <el-alert
                    title="⚠ 警告：检测到可能的分母为0情况"
                    type="error"
                    description="当前参数可能导致计算结果为无穷大(Infinity)或非数字(NaN)。建议调整参数范围，避免0作为分母。"
                    show-icon
                    :closable="false"
                  />
                </div>
              </div>
            </div>
            
            <!-- 无答案提示 -->
            <div v-if="blankCount > 0 && !hasAnswers" class="no-answer-tip">
              <el-alert
                title="请填写所有填空的计算公式"
                type="warning"
                description="已检测到填空位置，但尚未填写完整的计算公式"
                show-icon
                :closable="false"
              />
            </div>
          </div>
          
          <div class="preview-footer">
            <p class="preview-tip"><i class="el-icon-info"></i> 每次点击"刷新预览"按钮会生成新的随机参数值</p>
            <p v-if="hasInfinityWarning.includes(true)" class="infinity-tip">
              <i class="el-icon-warning"></i> 当前预览中检测到可能的分母为0情况，建议检查参数范围和公式
            </p>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 公式编辑器弹窗 -->
    <el-dialog 
      :visible.sync="showFormulaDialog" 
      title="插入公式" 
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
    
    <!-- 函数帮助对话框 -->
    <el-dialog 
      :visible.sync="showFunctionDialog" 
      title="可用数学函数帮助" 
      width="900px"
      custom-class="function-help-dialog"
    >
      <div class="function-help-container">     
        <!-- 分类标签 -->
        <div class="function-categories">
          <el-tag
            v-for="category in functionCategories"
            :key="category"
            :type="selectedCategory === category ? 'primary' : 'info'"
            size="small"
            class="category-tag"
            @click="selectCategory(category)"
          >
            {{ category }}
          </el-tag>
        </div>
        
        <!-- 函数列表 -->
        <div class="function-list">
          <!-- 基本运算 -->
          <div v-show="selectedCategory === '全部' || selectedCategory === '基本运算'" class="function-category-section">
            <h3><i class="el-icon-s-operation"></i> 基本运算</h3>
            <p class="category-description">支持标准的数学运算符和幂运算</p>
            <div class="functions-grid">
              <div class="function-item">
                <div class="function-name">幂运算</div>
                <div class="function-usage">x ** y 或 pow(x, y)</div>
                <div class="function-example">x² 写作 <code>x**2</code> 或 <code>pow(x, 2)</code></div>
                <div class="function-description">计算 x 的 y 次幂</div>
              </div>
              <div class="function-item">
                <div class="function-name">开方</div>
                <div class="function-usage">sqrt(x)</div>
                <div class="function-example">√4 写作 <code>sqrt(4)</code></div>
                <div class="function-description">计算 x 的平方根</div>
              </div>
            </div>
          </div>
          
          <!-- 三角函数 -->
          <div v-show="selectedCategory === '全部' || selectedCategory === '三角函数'" class="function-category-section">
            <h3><i class="el-icon-s-flag"></i> 三角函数</h3>
            <p class="category-description">角度单位为弧度，可使用 degrees() 和 radians() 转换</p>
            <div class="functions-grid">
              <div class="function-item">
                <div class="function-name">正弦</div>
                <div class="function-usage">sin(x)</div>
                <div class="function-example">sin(π/2) 写作 <code>sin(pi/2)</code></div>
                <div class="function-description">计算正弦值</div>
              </div>
              <div class="function-item">
                <div class="function-name">余弦</div>
                <div class="function-usage">cos(x)</div>
                <div class="function-example">cos(0) 写作 <code>cos(0)</code></div>
                <div class="function-description">计算余弦值</div>
              </div>
              <div class="function-item">
                <div class="function-name">正切</div>
                <div class="function-usage">tan(x)</div>
                <div class="function-example">tan(π/4) 写作 <code>tan(pi/4)</code></div>
                <div class="function-description">计算正切值</div>
              </div>
              <div class="function-item">
                <div class="function-name">反正弦</div>
                <div class="function-usage">asin(x)</div>
                <div class="function-example">arcsin(0.5) 写作 <code>asin(0.5)</code></div>
                <div class="function-description">计算反正弦值，返回值在 [-π/2, π/2] 之间</div>
              </div>
              <div class="function-item">
                <div class="function-name">反余弦</div>
                <div class="function-usage">acos(x)</div>
                <div class="function-example">arccos(0.5) 写作 <code>acos(0.5)</code></div>
                <div class="function-description">计算反余弦值，返回值在 [0, π] 之间</div>
              </div>
              <div class="function-item">
                <div class="function-name">反正切</div>
                <div class="function-usage">atan(x)</div>
                <div class="function-example">arctan(1) 写作 <code>atan(1)</code></div>
                <div class="function-description">计算反正切值，返回值在 [-π/2, π/2] 之间</div>
              </div>
              <!-- 添加的 degrees 和 radians 函数 -->
              <div class="function-item">
                <div class="function-name">弧度转角度</div>
                <div class="function-usage">degrees(x)</div>
                <div class="function-example">将 π 弧度转为角度：<code>degrees(pi)</code> 得到 180</div>
                <div class="function-description">将弧度值转换为角度值</div>
              </div>
              <div class="function-item">
                <div class="function-name">角度转弧度</div>
                <div class="function-usage">radians(x)</div>
                <div class="function-example">将 180 度转为弧度：<code>radians(180)</code> 得到 π</div>
                <div class="function-description">将角度值转换为弧度值</div>
              </div>
            </div>
          </div>
          
          <!-- 指数和对数 -->
          <div v-show="selectedCategory === '全部' || selectedCategory === '指数对数'" class="function-category-section">
            <h3><i class="el-icon-s-data"></i> 指数和对数</h3>
            <p class="category-description">指数函数和对数函数</p>
            <div class="functions-grid">
              <div class="function-item">
                <div class="function-name">自然对数</div>
                <div class="function-usage">log(x)</div>
                <div class="function-example">ln(e) 写作 <code>log(e)</code></div>
                <div class="function-description">计算以 e 为底的对数</div>
              </div>
              <div class="function-item">
                <div class="function-name">常用对数</div>
                <div class="function-usage">log10(x)</div>
                <div class="function-example">lg(100) 写作 <code>log10(100)</code></div>
                <div class="function-description">计算以 10 为底的对数</div>
              </div>
              <div class="function-item">
                <div class="function-name">二进制对数</div>
                <div class="function-usage">log2(x)</div>
                <div class="function-example">log₂(8) 写作 <code>log2(8)</code></div>
                <div class="function-description">计算以 2 为底的对数</div>
              </div>
              <div class="function-item">
                <div class="function-name">指数函数</div>
                <div class="function-usage">exp(x)</div>
                <div class="function-example">e² 写作 <code>exp(2)</code></div>
                <div class="function-description">计算 e 的 x 次幂</div>
              </div>
            </div>
          </div>
          
          <!-- 取整函数 -->
          <div v-show="selectedCategory === '全部' || selectedCategory === '取整函数'" class="function-category-section">
            <h3><i class="el-icon-sort"></i> 取整函数</h3>
            <p class="category-description">数字的取整和舍入函数</p>
            <div class="functions-grid">
              <div class="function-item">
                <div class="function-name">向下取整</div>
                <div class="function-usage">floor(x)</div>
                <div class="function-example">⌊3.7⌋ 写作 <code>floor(3.7)</code></div>
                <div class="function-description">返回小于或等于 x 的最大整数</div>
              </div>
              <div class="function-item">
                <div class="function-name">向上取整</div>
                <div class="function-usage">ceil(x)</div>
                <div class="function-example">⌈3.2⌉ 写作 <code>ceil(3.2)</code></div>
                <div class="function-description">返回大于或等于 x 的最小整数</div>
              </div>
            </div>
          </div>
          
          <!-- 数学常量 -->
          <div v-show="selectedCategory === '全部' || selectedCategory === '数学常量'" class="function-category-section">
            <h3><i class="el-icon-coin"></i> 数学常量</h3>
            <p class="category-description">常用的数学常量</p>
            <div class="functions-grid">
              <div class="function-item">
                <div class="function-name">圆周率</div>
                <div class="function-usage">pi</div>
                <div class="function-example">π 写作 <code>pi</code></div>
                <div class="function-description">圆周率 π，约等于 3.141592653589793</div>
              </div>
              <div class="function-item">
                <div class="function-name">自然常数</div>
                <div class="function-usage">e</div>
                <div class="function-example">e 写作 <code>e</code></div>
                <div class="function-description">自然常数 e，约等于 2.718281828459045</div>
              </div>
            </div>
          </div>
          
          <!-- 使用示例 -->
          <div class="usage-examples-section">
            <h3><i class="el-icon-lightning"></i> 使用示例</h3>
            <div class="examples-grid">
              <div class="example-item" @click="insertExample('sqrt(a**2 + b**2)')">
                <div class="example-title">勾股定理</div>
                <div class="example-code"><code>sqrt(a**2 + b**2)</code></div>
                <div class="example-description">计算直角三角形的斜边长度</div>
              </div>
              <div class="example-item" @click="insertExample('0.5 * m * v**2')">
                <div class="example-title">动能公式</div>
                <div class="example-code"><code>0.5 * m * v**2</code></div>
                <div class="example-description">计算物体的动能</div>
              </div>
              <div class="example-item" @click="insertExample('m * g * h')">
                <div class="example-title">重力势能</div>
                <div class="example-code"><code>m * g * h</code></div>
                <div class="example-description">计算物体的重力势能</div>
              </div>
              <div class="example-item" @click="insertExample('pow((1 + r/n), n*t)')">
                <div class="example-title">复利计算</div>
                <div class="example-code"><code>pow((1 + r/n), n*t)</code></div>
                <div class="example-description">计算复利因子</div>
              </div>
              <div class="example-item" @click="insertExample('sin(pi/2)')">
                <div class="example-title">正弦值</div>
                <div class="example-code"><code>sin(pi/2)</code></div>
                <div class="example-description">计算 90° 的正弦值</div>
              </div>
              <div class="example-item" @click="insertExample('log(100)/log(10)')">
                <div class="example-title">换底公式</div>
                <div class="example-code"><code>log(100)/log(10)</code></div>
                <div class="example-description">计算以 10 为底的对数（通用方法）</div>
              </div>
            </div>
          </div>
          
          <!-- 注意事项 -->
          <div class="usage-notes">
            <h3><i class="el-icon-warning"></i> 重要注意事项</h3>
            <div class="notes-content">
              <p>1. <strong>不要加 math. 前缀</strong>：直接使用函数名，如 <code>sqrt(x)</code> 而不是 <code>math.sqrt(x)</code></p>
              <p>2. <strong>使用正确的括号</strong>：所有函数调用都需要括号，如 <code>sqrt(4)</code> 而不是 <code>sqrt 4</code></p>
              <p>3. <strong>注意参数范围</strong>：某些函数有参数限制，如：
                <ul>
                  <li><code>sqrt(x)</code> 要求 x ≥ 0</li>
                  <li><code>log(x)</code> 要求 x > 0</li>
                  <li><code>asin(x)</code> 和 <code>acos(x)</code> 要求 -1 ≤ x ≤ 1</li>
                </ul>
              </p>
              <p>4. <strong>三角函数使用弧度制</strong>：所有三角函数（sin, cos, tan, asin, acos, atan）的参数和返回值都是弧度
                <ul>
                  <li>使用 <code>radians(角度)</code> 将角度转换为弧度</li>
                  <li>使用 <code>degrees(弧度)</code> 将弧度转换为角度</li>
                  <li>示例：<code>sin(radians(30))</code> 计算 sin(30°)</li>
                  <li>示例：<code>degrees(atan(1))</code> 计算 arctan(1) 的角度值</li>
                </ul>
              </p>
              <p>5. <strong>避免分母为0</strong>：在设置参数范围时，尽量避免参数为0导致除法运算产生Infinity
                <ul>
                  <li>示例：公式 <code>1/x</code> 中，参数 x 的范围应避开0</li>
                  <li>示例：公式 <code>a/(b-1)</code> 中，参数 b 的范围应避开1</li>
                </ul>
              </p>
              <p>6. <strong>使用标准运算符</strong>：支持 +, -, *, /, ** (幂运算)</p>
              <p>7. <strong>可以使用定义的参数</strong>：在公式中可以直接使用您在"参数规则设置"中定义的参数名</p>
            </div>
          </div>
        </div>
      </div>
      <div slot="footer">
        <el-button type="primary" @click="showFunctionDialog = false">关闭</el-button>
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
  name: 'RandomFillBlankTemplate',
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
        template_content: '',
        parameter_rules: [],
        correct_answer_formula: '',
        difficulty: 3,
        knowledge_ids: [],
        knowledge_names: [],
        question_image: '',
        remark: '',
        create_time: new Date(),
        title: '',
        status: 'draft'  // 添加状态字段，默认为草稿
      },
      
      // 填空答案设置
      blanks: [],
      
      // 预览数据
      previewData: {
        parameters: {},
        answerResults: []
      },
      
      // 计算结果
      answerResults: [],
      // Infinity/NAN警告
      hasInfinityWarning: [],
      
      // 函数帮助对话框相关
      showFunctionDialog: false,
      selectedCategory: '全部',
      functionCategories: ['全部', '基本运算', '三角函数', '指数对数', '取整函数', '数学常量'],

      // 编辑器相关
      editorRef: null,
      mode: 'default',
      
      // 公式编辑器相关
      showFormulaDialog: false,
      showQuickFormulaDialog: false,
      formulaText: '',
      formulaTab: 'inline', // normal, inline, block
      quickFormulaTab: 'algebra',
      
      // 输入法防抖定时器
      formulaInputTimers: [],
      editorChangeTimer: null, // 编辑器变化防抖定时器
      
      // 编辑器配置
      editorConfig: {
        placeholder: '请输入题目内容，使用"插入参数"按钮添加参数占位符，使用"插入填空"按钮添加填空题的空缺部分...',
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
          'redo',
          '|',
          'fullScreen'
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
      if (!this.template.template_content) return 0;
      // 统计"______"的数量
      const blankMatches = this.template.template_content.match(/_{6}/g);
      return blankMatches ? blankMatches.length : 0;
    },
    // 检查是否有答案
    hasAnswers() {
      if (this.blankCount === 0) return false;
      return this.blanks.length > 0 && this.blanks.every(blank => blank.formula && blank.formula.trim());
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
    
    // 监听参数规则变化，重新生成预览
    'template.parameter_rules': {
      handler() {
        this.generateRandomParameters();
        this.calculateAnswers();
      },
      deep: true
    },
    
    // 监听填空公式变化
    'blanks': {
      handler() {
        this.calculateAnswers();
        this.updateAnswer();
      },
      deep: true
    }
  },
  mounted() {
    // 加载知识点数据
    this.fetchKnowledgeData();
    
    // 初始生成预览
    setTimeout(() => {
      this.generateRandomParameters();
    }, 100);

    // 监听剪贴板粘贴事件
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
      
      // 设置初始值
      if (this.template.template_content) {
        this.editorRef.setHtml(this.template.template_content);
      }
    },

    // 编辑器内容变化回调
    handleEditorChange(editor) {
      const newContent = editor.getHtml();
      if (newContent !== this.template.template_content) {
        this.template.template_content = newContent;
        
        // 防抖更新填空数组
        if (this.editorChangeTimer) {
          clearTimeout(this.editorChangeTimer);
        }
        this.editorChangeTimer = setTimeout(() => {
          this.updateBlanksFromContent();
        }, 500);
      }
    },
    
    // 初始化填空数组
    initializeBlanks() {
      this.updateBlanksFromContent();
    },
    
    // 从内容更新填空数组
    updateBlanksFromContent() {
      if (!this.template.template_content) {
        this.blanks = [];
        return;
      }
      
      const blankCount = this.blankCount;
      
      if (blankCount === 0) {
        this.blanks = [];
        return;
      }
      
      // 如果现有的填空数量与检测到的数量不一致，重新初始化
      if (this.blanks.length !== blankCount) {
        const newBlanks = [];
        for (let i = 0; i < blankCount; i++) {
          // 保留原有的答案公式，如果有的话
          const existingFormula = this.blanks[i] ? this.blanks[i].formula : '';
          newBlanks.push({
            formula: existingFormula,
            errors: []  // 添加错误信息数组
          });
        }
        this.blanks = newBlanks;
      }
      
      // 延迟更新答案
      this.$nextTick(() => {
        this.updateAnswer();
      });
    },
    
    // 清理公式字符串，移除全角字符和不可见字符
    cleanFormulaString(formula) {
      if (!formula) return '';
      
      // 1. 移除所有不可见控制字符（零宽空格、零宽连接符等）
      let cleaned = formula.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '');
      
      // 2. 将全角字符转换为半角字符
      // 全角空格 -> 半角空格
      cleaned = cleaned.replace(/\u3000/g, ' ');
      // 全角字母、数字、符号 -> 半角
      cleaned = cleaned.replace(/[\uFF01-\uFF5E]/g, function(ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
      });
      
      // 3. 移除多余的空格（保留必要的空格）
      cleaned = cleaned.replace(/\s+/g, ' ').trim();
      
      return cleaned;
    },
    
    // 验证公式
    validateFormula(formula, index) {
      const errors = [];
      
      if (!formula || formula.trim() === '') {
        return errors; // 空公式不验证
      }
      
      // 先清理字符串
      const cleanedFormula = this.cleanFormulaString(formula);
      
      // 检查是否包含中文字符
      if (/[\u4e00-\u9fa5]/.test(cleanedFormula)) {
        errors.push('公式中不能包含中文字符，请使用英文或数学符号');
      }
      
      // 检查是否包含全角字符（清理后应该没有，但做二次检查）
      const fullWidthChars = cleanedFormula.match(/[\uFF01-\uFF5E\u3000]/g);
      if (fullWidthChars) {
        errors.push(`检测到全角字符：${fullWidthChars.join('')}，请使用半角字符`);
      }
      
      // 原有的验证逻辑（使用清理后的公式）
      const functionNames = new Set([
        'sqrt', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
        'log', 'log10', 'log2', 'exp', 'abs', 'pow', 'round',
        'floor', 'ceil', 'degrees', 'radians'
      ]);
      
      const mathConstants = new Set(['pi', 'e']);
      
      // 获取参数名
      const paramNames = this.template.parameter_rules.map(p => p.name);
      const allValidNames = [...functionNames, ...mathConstants, ...paramNames];
      
      // 构建正则表达式匹配变量名
      const variableRegex = new RegExp(
        `\\b(${allValidNames.join('|')})\\b`, 
        'g'
      );
      
      // 移除所有合法变量名，检查剩余内容
      let testFormula = cleanedFormula;
      testFormula = testFormula.replace(variableRegex, '');
      // 移除数字、小数点、运算符、括号
      testFormula = testFormula.replace(/[0-9\.\s\+\-\*\/\^\(\)]/g, '');
      
      if (testFormula.length > 0) {
        errors.push(`公式包含非法字符或未定义的变量：${testFormula}`);
      }
      
      return errors;
    },
    
    // 处理公式输入
    handleFormulaInput(index) {
      // 清除之前的定时器
      if (this.formulaInputTimers[index]) {
        clearTimeout(this.formulaInputTimers[index]);
      }
      
      // 设置防抖，500ms后验证
      this.formulaInputTimers[index] = setTimeout(() => {
        const formula = this.blanks[index].formula;
        if (formula && formula.trim()) {
          // 先清理输入
          const cleaned = this.cleanFormulaString(formula);
          if (cleaned !== formula) {
            // 如果清理后有变化，更新输入框
            this.$set(this.blanks[index], 'formula', cleaned);
          }
          
          // 验证公式
          const errors = this.validateFormula(cleaned, index);
          this.$set(this.blanks[index], 'errors', errors);
          
          // 如果有错误，显示第一个错误
          if (errors.length > 0) {
            console.warn(`公式${index + 1}错误:`, errors[0]);
          }
        } else {
          this.$set(this.blanks[index], 'errors', []);
        }
        
        // 重新计算答案
        this.calculateAnswers();
      }, 500);
    },
    
    // 处理公式失去焦点
    handleFormulaBlur(index) {
      if (this.formulaInputTimers[index]) {
        clearTimeout(this.formulaInputTimers[index]);
      }
      
      const formula = this.blanks[index].formula;
      if (formula && formula.trim()) {
        const cleaned = this.cleanFormulaString(formula);
        if (cleaned !== formula) {
          this.$set(this.blanks[index], 'formula', cleaned);
        }
        
        const errors = this.validateFormula(cleaned, index);
        this.$set(this.blanks[index], 'errors', errors);
        
        if (errors.length > 0) {
          this.$message.warning(`第${index + 1}个填空公式有误: ${errors[0]}`);
        }
      }
      
      this.calculateAnswers();
    },
    
    // 生成随机参数
    generateRandomParameters() {
      const parameters = {};
      this.template.parameter_rules.forEach(rule => {
        if (rule.name && rule.min !== undefined && rule.max !== undefined) {
          // 根据步长生成随机值
          const steps = Math.floor((rule.max - rule.min) / rule.step) + 1;
          const randomStep = Math.floor(Math.random() * steps);
          const value = rule.min + randomStep * rule.step;
          // 保留2位小数
          parameters[rule.name] = Math.round(value * 100) / 100;
        }
      });
      this.previewData.parameters = parameters;
      
      // 重新计算答案
      this.calculateAnswers();
    },

    // 显示函数帮助对话框
    showFunctionHelp() {
      this.showFunctionDialog = true;
    },
    
    // 选择函数分类
    selectCategory(category) {
      this.selectedCategory = category;
    },

    // 计算所有填空答案
    calculateAnswers() {
      if (this.blankCount === 0 || !this.hasAnswers) {
        this.answerResults = [];
        this.hasInfinityWarning = [];
        return;
      }
      
      const results = [];
      const infinityWarnings = [];
      
      this.blanks.forEach((blank, index) => {
        if (blank.formula && blank.formula.trim()) {
          try {
            // 创建安全的计算环境
            const paramNames = Object.keys(this.previewData.parameters);
            const paramValues = Object.values(this.previewData.parameters);
            
            // 定义可用的数学函数（直接使用，不要加math.前缀）
            const mathFunctions = {
              sqrt: Math.sqrt,
              sin: Math.sin,
              cos: Math.cos,
              tan: Math.tan,
              asin: Math.asin,
              acos: Math.acos,
              atan: Math.atan,
              log: Math.log,
              log10: Math.log10,
              log2: Math.log2,
              exp: Math.exp,
              abs: Math.abs,
              pow: Math.pow,
              round: Math.round,
              floor: Math.floor,
              ceil: Math.ceil,
              random: Math.random,
              min: Math.min,
              degrees: (x) => x * (180 / Math.PI),  // 弧度转角度
              radians: (x) => x * (Math.PI / 180),  // 角度转弧度
            };
            
            // 定义常量
            const constants = {
              pi: Math.PI,
              e: Math.E
            };
            
            // 合并所有变量
            const allNames = [
              ...paramNames, 
              ...Object.keys(mathFunctions), 
              ...Object.keys(constants)
            ];
            
            const allValues = [
              ...paramValues, 
              ...Object.values(mathFunctions), 
              ...Object.values(constants)
            ];
            
            // 构建函数
            const func = new Function(...allNames, `return ${blank.formula};`);
            const result = func(...allValues);
            
            // 检查是否为Infinity或NaN
            let isInfinity = false;
            if (typeof result === 'number') {
              if (!isFinite(result) || isNaN(result)) {
                isInfinity = true;
              }
            }
            
            infinityWarnings[index] = isInfinity;
            
            // 格式化结果
            if (isInfinity) {
              results.push('Infinity');
            } else if (typeof result === 'number') {
              // 如果是整数，不显示小数位
              if (result === Math.floor(result)) {
                results.push(result.toString());
              } else {
                // 保留4位小数，去掉末尾的0
                const formatted = result.toFixed(4).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
                results.push(formatted);
              }
            } else {
              results.push(String(result));
            }
          } catch (error) {
            console.error('公式计算错误:', error, '公式:', blank.formula);
            results.push(null);
            infinityWarnings[index] = false;
          }
        } else {
          results.push(null);
          infinityWarnings[index] = false;
        }
      });
      
      this.answerResults = results;
      this.hasInfinityWarning = infinityWarnings;
      
      // 如果有Infinity警告，显示提示
      if (infinityWarnings.some(warning => warning)) {
        this.$message.warning({
          message: '检测到可能的分母为0情况，导致计算结果为无穷大(Infinity)。建议调整参数范围，避免0作为分母。',
          duration: 5000
        });
      }
    },
    
    // 刷新预览
    refreshPreview() {
      this.generateRandomParameters();
      this.$message.success('预览已刷新，生成新的随机参数');
    },
    
    // 保存模板
    handleSaveCommand(command) {
      this.template.status = command; // 设置状态
      this.saveTemplate(command);
    },

    saveTemplate(status) {
      try {
        // 基本的必填验证
        if (!this.template.template_content || this.template.template_content.trim() === '') {
          this.$message.error('题目内容不能为空');
          return;
        }
        
        if (this.blankCount === 0) {
          this.$message.error('请至少添加一个填空位置（使用"______"）');
          return;
        }
        
        // 验证参数规则
        if (!this.template.parameter_rules || this.template.parameter_rules.length === 0) {
          this.$message.error('请至少添加一个参数规则');
          return;
        }
        
        // 验证参数名称是否有效
        const invalidParams = this.template.parameter_rules.filter(
          rule => !rule.name || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(rule.name)
        );
        if (invalidParams.length > 0) {
          this.$message.error('参数名称必须是有效的变量名（字母、数字、下划线，且以字母或下划线开头）');
          return;
        }
        
        // 验证参数值范围
        for (const rule of this.template.parameter_rules) {
          if (rule.min > rule.max) {
            this.$message.error(`参数 "${rule.name}" 的最小值不能大于最大值`);
            return;
          }
          if (rule.step <= 0) {
            this.$message.error(`参数 "${rule.name}" 的步长必须大于0`);
            return;
          }
        }
        
        // 如果是发布状态，进行更严格的验证
        if (status === 'published') {
          // 验证模板内容中的参数占位符
          const paramNames = this.template.parameter_rules.map(rule => rule.name);
          for (const paramName of paramNames) {
            if (!this.template.template_content.includes(`{{${paramName}}}`)) {
              this.$message.error(`模板内容中未找到参数 "${paramName}" 的占位符（使用 {{${paramName}}} 格式）`);
              return;
            }
          }
          
          // 验证所有填空都有答案公式
          if (!this.hasAnswers) {
            this.$message.error('请填写所有填空的计算公式');
            return;
          }
          
          // 检查公式错误
          let hasFormulaErrors = false;
          for (let i = 0; i < this.blanks.length; i++) {
            const blank = this.blanks[i];
            if (blank.errors && blank.errors.length > 0) {
              this.$message.error(`第${i + 1}个填空公式有误: ${blank.errors[0]}`);
              hasFormulaErrors = true;
            }
          }
          if (hasFormulaErrors) {
            return;
          }
          
          // 验证所有答案公式都能正确计算
          if (this.answerResults.some(result => result === null)) {
            this.$message.error('部分公式计算有误，请检查公式语法');
            return;
          }
          
          // 检查是否有Infinity结果
          if (this.hasInfinityWarning.some(warning => warning)) {
            this.$confirm('检测到可能的分母为0情况，这会导致计算结果为无穷大(Infinity)。是否继续发布？建议调整参数范围避免0作为分母。', '警告', {
              confirmButtonText: '继续发布',
              cancelButtonText: '取消',
              type: 'warning'
            }).then(() => {
              this.doSaveTemplate(status);
            }).catch(() => {
              this.$message.info('已取消发布');
            });
            return;
          }
        } else {
          // 草稿状态，只检查公式错误，不要求必须填写
          let hasFormulaErrors = false;
          for (let i = 0; i < this.blanks.length; i++) {
            const blank = this.blanks[i];
            if (blank.errors && blank.errors.length > 0) {
              this.$message.error(`第${i + 1}个填空公式有误: ${blank.errors[0]}`);
              hasFormulaErrors = true;
            }
          }
          if (hasFormulaErrors) {
            return;
          }
        }
        
        this.doSaveTemplate(status);
        
      } catch (error) {
        console.error('保存失败:', error);
        this.$message.error(`保存失败: ${error.message}`);
      }
    },

    getUserId() {
      if (this.$store && this.$store.state.User && this.$store.state.User.uid) {
        return this.$store.state.User.uid;
      }
      
      if (localStorage.getItem('user_id')) {
        return localStorage.getItem('user_id');
      }
      
      if (sessionStorage.getItem('user_id')) {
        return sessionStorage.getItem('user_id');
      }
      
      return null;
    },
    
    // 执行保存模板
    async doSaveTemplate(status) {
      // 构建答案公式数组
      const answerFormulas = this.blanks.map(blank => blank.formula || '');
      
      // 构建提交数据
      const submitData = {
        template_content: this.template.template_content,
        parameter_rules: this.template.parameter_rules,
        correct_answer_formula: answerFormulas, // 允许空字符串
        difficulty: this.template.difficulty || 3,
        knowledge_ids: this.selectedKnowledgeIds,
        knowledge_names: this.template.knowledge_names || [],
        question_image: this.template.question_image || '',
        remark: this.template.remark || '',
        title: this.template.title || '',
        status: status // 传递状态
      };
      
      console.log('提交数据:', submitData);
      
      // 从存储中获取用户ID
      const userId = this.getUserId();
      
      if (!userId) {
        this.$message.error('用户ID不存在，请重新登录');
        this.$router.push('/login');
        return;
      }
      
      // 显示加载状态
      const loadingInstance = this.$loading({
        lock: true,
        text: status === 'published' ? '发布中...' : '保存草稿中...',
        spinner: 'el-icon-loading',
        background: 'rgba(0, 0, 0, 0.7)'
      });
      
      try {
        // 调用后端API保存模板
        const response = await this.$axios.post('/blank-random/save', submitData, {
          params: { uid: userId }
        });
        
        loadingInstance.close();
        
        if (response.status === 201) {
          const savedTemplate = response.data;
          
          const message = status === 'published' ? '题目发布成功' : '草稿保存成功';
          this.$message.success(message);
          
          this.$notify({
            title: '保存成功',
            message: `${status === 'published' ? '题目已成功发布' : '草稿已成功保存'}，可以继续编辑或查看列表`,
            type: 'success',
            duration: 3000
          });
          
          // 根据保存类型提示下一步操作
          if (status === 'draft') {
            this.$confirm('草稿已保存！', '提示', {
              confirmButtonText: '继续创建',
              cancelButtonText: '查看草稿列表',
              type: 'success'
            }).then(() => {
              this.resetForm();
              // 继续编辑，不跳转
            }).catch(() => {
              this.$router.push('/manage/view-blank-random?status=draft');
            });
          } else {
            this.$confirm('题目已发布，是否跳转到题目列表？', '提示', {
              confirmButtonText: '查看列表',
              cancelButtonText: '继续创建',
              type: 'success'
            }).then(() => {
              this.$router.push('/manage/view-blank-random');
            }).catch(() => {
              this.resetForm();
            });
          }
          
        } else {
          this.$message.error(`保存失败: ${response.data.detail || '未知错误'}`);
        }
      } catch (error) {
        loadingInstance.close();
        console.error('保存失败:', error);
        
        if (error.response) {
          const errorData = error.response.data;
          const errorMessage = errorData.detail || errorData.message || '保存失败';
          const errorCode = errorData.code || '';
          
          let userFriendlyMessage = errorMessage;
          
          // 根据错误代码显示更具体的错误信息
          switch (errorCode) {
            case 'user_id_required':
              userFriendlyMessage = '用户ID不能为空，请重新登录';
              break;
            case 'user_not_found':
              userFriendlyMessage = '用户不存在，请重新登录';
              break;
            case 'parameter_rules_required':
              userFriendlyMessage = '至少需要一个参数规则';
              break;
            case 'duplicate_parameter_name':
              userFriendlyMessage = '参数名称不能重复';
              break;
            case 'invalid_parameter_name':
              userFriendlyMessage = '参数名称必须是有效的变量名（字母、数字、下划线，且以字母或下划线开头）';
              break;
            case 'parameter_placeholder_missing':
              userFriendlyMessage = '模板内容中缺少参数占位符，请确保模板中包含所有参数的 {{参数名}} 占位符';
              break;
            case 'no_blank_found':
              userFriendlyMessage = '题目内容中未检测到填空位置（使用______表示填空）';
              break;
            case 'blank_formula_mismatch':
              userFriendlyMessage = '填空数量与公式数量不一致';
              break;
            case 'undefined_parameter':
              userFriendlyMessage = '公式中使用了未定义的参数';
              break;
            case 'knowledge_not_found':
              userFriendlyMessage = '部分知识点ID不存在';
              break;
            case 'invalid_difficulty':
              userFriendlyMessage = '难度值必须在1-5之间';
              break;
            case 'invalid_status':
              userFriendlyMessage = '状态值无效，必须是 draft 或 published';
              break;
          }
          
          this.$message.error(`保存失败: ${userFriendlyMessage}`);
          
          // 如果是权限或登录相关错误，跳转到登录页
          if (['user_id_required', 'user_not_found', 'permission_denied'].includes(errorCode)) {
            setTimeout(() => {
              this.$router.push('/login');
            }, 2000);
          }
        } else if (error.request) {
          this.$message.error('网络错误，请检查网络连接');
        } else {
          this.$message.error(`请求配置错误: ${error.message}`);
        }
      }
    },
    
    // 重置表单
    resetForm() {
      this.template = {
        template_content: '',
        parameter_rules: [],
        correct_answer_formula: '',
        difficulty: 3,
        knowledge_ids: [],
        knowledge_names: [],
        question_image: '',
        remark: '',
        create_time: new Date(),
        title: '',
        status: 'draft'  // 重置时保持草稿状态
      };
      this.selectedKnowledgeIds = [];
      this.selectedKnowledgeList = [];
      this.blanks = [];
      this.previewData = {
        parameters: {},
        answerResults: []
      };
      this.answerResults = [];
      this.hasInfinityWarning = [];
      this.formulaText = '';
      this.formulaInputTimers = [];
      
      // 重置编辑器内容
      if (this.editorRef && !this.editorRef.isDestroyed) {
        this.editorRef.setHtml('');
      }
      
      // 重置树形选择器
      if (this.$refs.knowledgeTree) {
        this.$refs.knowledgeTree.setCheckedKeys([]);
      }
      
      this.$message.success('表单已重置');
    },
    
    // 参数设置方法
    addParameter() {
      this.template.parameter_rules.push({
        name: `param${this.template.parameter_rules.length + 1}`,
        min: 0,
        max: 10,
        step: 1
      });
    },
    
    removeParameter(index) {
      this.template.parameter_rules.splice(index, 1);
    },
    
    // 验证参数名称
    validateParameterName(rule, index) {
      if (!rule.name || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(rule.name)) {
        this.$message.error(`参数"${rule.name}"必须是有效的变量名（字母、数字、下划线，且以字母或下划线开头）`);
        
        // 恢复为默认名称
        this.$set(this.template.parameter_rules, index, {
          ...rule,
          name: `param${index + 1}`
        });
      }
    },
    
    // 插入参数占位符
    insertParameter() {
      if (this.template.parameter_rules.length > 0) {
        // 如果有定义的参数，显示参数列表让用户选择
        const paramNames = this.template.parameter_rules.map(rule => rule.name).filter(name => name);
        
        this.$prompt('请输入参数名', '插入参数', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          inputValue: paramNames[0],
          inputPlaceholder: '请输入参数名',
          inputValidator: (value) => {
            if (!value) return '参数名不能为空';
            if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value)) {
              return '参数名必须是有效的变量名（字母、数字、下划线，且以字母或下划线开头）';
            }
            return true;
          }
        }).then(({ value }) => {
          if (value) {
            this.insertText(`{{${value}}}`);
          }
        }).catch(() => {
          // 用户取消
        });
      } else {
        // 如果没有定义参数，提示先添加参数
        this.$message.warning('请先添加参数规则');
      }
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
      } else {
        this.$message.warning('编辑器未初始化');
      }
    },
    
    // 显示公式编辑器
    showFormulaEditor() {
      this.formulaText = '';
      this.formulaTab = 'inline';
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
    
    // 插入行内公式
    insertInlineFormula() {
      if (!this.formulaText.trim()) {
        this.$message.warning('请输入公式内容');
        return;
      }
      
      this.insertText(`$${this.formulaText}$`);
      this.showFormulaDialog = false;
      this.formulaText = '';
    },
    
    // 插入块级公式
    insertBlockFormula() {
      if (!this.formulaText.trim()) {
        this.$message.warning('请输入公式内容');
        return;
      }
      
      this.insertText(`\n$$${this.formulaText}$$\n`);
      this.showFormulaDialog = false;
      this.formulaText = '';
    },
    
    // 插入公式示例
    insertExample(example) {
      this.formulaText = example;
    },
    
    // 插入函数示例
    insertFunctionExample(example) {
      // 获取当前活跃的填空
      const activeBlankIndex = this.getActiveBlankIndex();
      if (activeBlankIndex !== -1) {
        this.$set(this.blanks[activeBlankIndex], 'formula', example);
        this.updateAnswer();
      } else if (this.blanks.length > 0) {
        // 如果没有活跃填空，插入到第一个填空
        this.$set(this.blanks[0], 'formula', example);
        this.updateAnswer();
      }
      
      this.$message({
        message: `已插入示例: ${example}`,
        type: 'success',
        duration: 2000
      });
      
      this.showFunctionDialog = false;
    },
    
    // 获取当前活跃的填空索引
    getActiveBlankIndex() {
      // 这里可以实现获取当前聚焦的填空输入框的索引
      // 简化实现：返回第一个有焦点的填空索引
      // 您可以根据实际情况修改这个方法
      return 0;
    },
    
    // 更新答案
    updateAnswer() {
      // 构建答案公式数组
      const answerFormulas = this.blanks.map(blank => blank.formula);
      this.template.correct_answer_formula = JSON.stringify(answerFormulas);
      
      // 重新计算答案
      this.calculateAnswers();
    },
    
    // 渲染预览内容
    renderPreviewContent() {
      if (!this.template.template_content) return '';
      
      let content = this.template.template_content;
      
      // 处理换行符
      content = content.replace(/\\n/g, '<br>');
      
      // 替换参数占位符
      if (this.previewData.parameters) {
        // 先处理所有已定义的参数
        this.template.parameter_rules.forEach(rule => {
          if (rule.name && this.previewData.parameters[rule.name] !== undefined) {
            const regex = new RegExp(`\\{\\{${rule.name}\\}\\}`, 'g');
            content = content.replace(regex, `<span class="param-value">${this.previewData.parameters[rule.name]}</span>`);
          }
        });
        
        // 再处理剩余的未定义参数占位符（显示为红色提示）
        content = content.replace(/\{\{(\w+)\}\}/g, (match, paramName) => {
          return `<span class="param-error">[未定义参数: ${paramName}]</span>`;
        });
      } else {
        // 没有参数时，直接显示占位符格式
        content = content.replace(/\{\{(\w+)\}\}/g, '<span class="param-placeholder">$&</span>');
      }
      
      // 处理块级公式：$$...$$
      content = content.replace(/\$\$([^$]+)\$\$/g, (match, formula) => {
        try {
          return katex.renderToString(formula, {
            throwOnError: false,
            displayMode: true
          });
        } catch (e) {
          console.error('块级公式渲染错误:', e);
          return `<span class="formula-error">\$\
$${formula}\$\$</span>`;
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
          console.error('行内公式渲染错误:', e);
          return `<span class="formula-error">\$${formula}\$</span>`;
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
        console.error('行内公式预览渲染错误:', e);
        return `<span class="formula-error">\$${formula}\$</span>`;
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
        console.error('块级公式预览渲染错误:', e);
        return `<span class="formula-error">\$\$${formula}\$\$</span>`;
      }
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
      let errorMessage = '图片上传失败';
      if (error && error.message) {
        errorMessage += ': ' + error.message;
      }
      this.$message.error(errorMessage);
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
    
    // 清除所有定时器
    this.formulaInputTimers.forEach(timer => {
      if (timer) clearTimeout(timer);
    });

    // 移除剪贴板监听
    this.removeClipboardListener();
  }
};
</script>

<style scoped>
@import '@wangeditor/editor/dist/css/style.css';

.random-question-container {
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
  justify-content: flex-end;
}

.editor-layout {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  height: auto;
  margin-top: 20px;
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

/* 参数设置样式 */
.parameter-settings {
  margin-top: 0;
  margin-bottom: 25px;
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.parameter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding-bottom: 0;
  border-bottom: none;
}

.parameter-header h3 {
  margin: 0;
  font-size: 16px;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
}

.parameter-header h3 i {
  color: #409EFF;
}

.usage-tip {
  margin-top: 20px;
  padding: 15px;
  background-color: #ecf5ff;
  border-radius: 6px;
  font-size: 13px;
  color: #606266;
  border-left: 4px solid #409EFF;
}

.usage-tip p {
  margin: 5px 0;
}

.usage-tip code {
  background-color: #f1f1f1;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: monospace;
  color: #e83e8c;
}

.empty-tip {
  margin: 20px 0;
  text-align: center;
}

.parameter-table >>> .el-table__cell {
  padding: 8px 0;
}

.parameter-table >>> .el-input__inner {
  height: 32px;
  line-height: 32px;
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
  color: #606266;
  line-height: 1.5;
}

.editor-tip p {
  margin: 5px 0;
  display: flex;
  align-items: center;
  gap: 5px;
}

.editor-tip p:first-child {
  margin-top: 0;
}

.editor-tip code {
  background-color: #f1f1f1;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Courier New', monospace;
  color: #e83e8c;
  font-size: 11px;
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

.upload-progress {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.9);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10;
  border-radius: 6px;
}

.upload-progress-text {
  margin-top: 10px;
  font-size: 14px;
  color: #409EFF;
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

.input-hint {
  margin-bottom: 20px;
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

.formula-error {
  color: #f56c6c;
  font-size: 12px;
  padding: 5px 10px;
  background-color: #fef0f0;
  border-radius: 4px;
  border-left: 4px solid #f56c6c;
  display: flex;
  align-items: center;
  gap: 5px;
}

.formula-editor {
  margin-bottom: 15px;
}

.formula-input {
  margin-bottom: 10px;
}

.formula-input.has-error >>> .el-textarea__inner {
  border-color: #f56c6c;
}

.formula-tip {
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}

.formula-tip p {
  margin: 5px 0;
  display: flex;
  align-items: center;
  gap: 5px;
}

.param-tag {
  background-color: #f1f1f1;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Courier New', monospace;
  color: #e83e8c;
  font-size: 11px;
  margin-right: 5px;
}

.blank-preview {
  background: #f0f9ff;
  border-radius: 6px;
  padding: 12px;
  border: 1px solid #b3e0ff;
  margin-top: 10px;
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

.answer-value {
  font-size: 16px;
  font-weight: bold;
  color: #67C23A;
}

.answer-error {
  font-size: 14px;
  color: #F56C6C;
  font-style: italic;
}

.infinity-warning {
  margin-top: 10px;
  padding: 8px 12px;
  background-color: #fef0f0;
  border-radius: 4px;
  border-left: 4px solid #f56c6c;
  font-size: 12px;
  color: #f56c6c;
  display: flex;
  align-items: center;
  gap: 5px;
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

.preview-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
}

.preview-tip {
  font-size: 12px;
  color: #909399;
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

.parameters-preview {
  margin-top: 20px;
  padding: 20px;
  background: white;
  border-radius: 8px;
  border: 1px solid #ebeef5;
  margin-bottom: 20px;
}

.parameters-preview .preview-header {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
  font-weight: bold;
  color: #303133;
}

.parameters-preview .preview-header i {
  margin-right: 8px;
  font-size: 18px;
  color: #409EFF;
}

.parameters-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 15px;
}

.parameter-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
}

.param-name {
  font-weight: bold;
  color: #606266;
  margin-bottom: 5px;
}

.param-value {
  font-size: 18px;
  font-weight: bold;
  color: #409EFF;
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

.preview-content-text >>> .param-value {
  background-color: #e6f7ff;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Courier New', monospace;
  color: #1890ff;
  border: 1px solid #91d5ff;
  font-weight: bold;
}

.preview-content-text >>> .param-error {
  background-color: #f8d7da;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: monospace;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

.preview-content-text >>> .param-placeholder {
  background-color: #fff2cc;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: monospace;
  color: #b38c00;
  border: 1px dashed #ffd966;
}

.preview-content-text >>> .katex {
  font-size: 1.1em;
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

.answer-value-text {
  flex: 1;
  font-size: 15px;
  color: #303133;
  word-break: break-word;
  font-weight: bold;
  color: #67C23A;
}

.infinity-alert {
  margin-top: 20px;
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

.preview-footer .preview-tip {
  margin: 0;
  font-size: 12px;
  color: #909399;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.infinity-tip {
  margin-top: 10px;
  font-size: 12px;
  color: #f56c6c;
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

.formula-tabs {
  margin-top: 20px;
}

.formula-input-area {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 14px;
}

.params-reference {
  margin-top: 10px;
}

.params-reference h4 {
  margin: 15px 0 10px 0;
  color: #606266;
  font-size: 14px;
}

.params-reference h4:first-child {
  margin-top: 0;
}

.params-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}

.param-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f8f9fa;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.param-item .param-name {
  font-weight: bold;
  color: #409EFF;
  font-family: 'Courier New', monospace;
}

.param-item .param-range {
  font-size: 12px;
  color: #909399;
}

.no-params {
  padding: 20px;
  text-align: center;
  color: #909399;
  background: #f8f9fa;
  border-radius: 4px;
  margin-bottom: 20px;
}

.math-functions {
  margin-top: 10px;
}

.function-group {
  margin-bottom: 15px;
}

.function-group h5 {
  margin: 0 0 8px 0;
  color: #606266;
  font-size: 13px;
  font-weight: 600;
}

.function-list {
  /* display: flex; */
  flex-wrap: wrap;
  gap: 8px;
}

.function-item {
  padding: 6px 10px;
  background: #f5f7fa;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-family: 'Courier New', monospace;
}

.function-item:hover {
  background: #409EFF;
  color: white;
  border-color: #409EFF;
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
  font-family: 'Courier New', monospace;
  font-size: 13px;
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

.formula-preview {
  margin-top: 20px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #ebeef5;
}

.formula-preview h4 {
  margin: 0 0 10px 0;
  color: #606266;
  font-size: 14px;
}

.preview-render {
  padding: 15px;
  background: white;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  min-height: 60px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.preview-render code {
  font-family: 'Courier New', monospace;
  font-size: 14px;
  color: #e83e8c;
  background: #f8f9fa;
  padding: 8px;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.preview-result {
  font-size: 14px;
  color: #606266;
}

.result-value {
  font-weight: bold;
  color: #67C23A;
  margin-left: 5px;
}

.manual-formula-container {
  width: 100%;
}

.manual-tip {
  margin-bottom: 15px;
  padding: 10px;
  background: #f0f9ff;
  border-radius: 6px;
  border: 1px solid #b3e0ff;
  font-size: 13px;
  color: #409EFF;
}

.manual-tip p {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 5px;
}

.manual-preview {
  margin-top: 20px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #ebeef5;
}

.manual-preview h4 {
  margin: 0 0 10px 0;
  color: #606266;
  font-size: 14px;
}

.manual-preview .preview-render {
  text-align: center;
  min-height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.manual-preview .preview-render >>> .katex {
  font-size: 1.2em;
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
  font-size: 14px;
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

/* 函数帮助对话框样式 */
.function-help-container {
  max-height: 70vh;
  overflow-y: auto;
  padding-right: 10px;
}

.function-categories {
  margin-top: 10px;
  margin-bottom: 20px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.category-tag {
  cursor: pointer;
  transition: all 0.3s;
}

.category-tag:hover {
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.function-category-section {
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 1px solid #eee;
}

.function-category-section:last-child {
  border-bottom: none;
}

.function-category-section h3 {
  color: #409EFF;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.category-description {
  color: #666;
  font-size: 13px;
  margin-bottom: 15px;
  line-height: 1.5;
}

.functions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 15px;
  margin-top: 15px;
}

.function-item {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 15px;
  border-left: 4px solid #409EFF;
  transition: all 0.3s;
  cursor: pointer;
}

.function-item:hover {
  background: #f0f7ff;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.1);
}

.function-name {
  font-weight: bold;
  color: #409EFF;
  font-size: 15px;
  margin-bottom: 5px;
}

.function-usage {
  font-family: 'Consolas', 'Monaco', monospace;
  color: #E6A23C;
  font-size: 13px;
  margin-bottom: 8px;
  background: #fdf6ec;
  padding: 4px 8px;
  border-radius: 4px;
  display: inline-block;
}

.function-example {
  font-size: 12px;
  color: #666;
  margin-bottom: 8px;
  line-height: 1.5;
}

.function-example code {
  background: #fff;
  padding: 2px 6px;
  border-radius: 3px;
  color: #F56C6C;
  font-weight: bold;
}

.function-description {
  font-size: 12px;
  color: #999;
  line-height: 1.4;
}

/* 使用示例部分 */
.usage-examples-section {
  margin-top: 30px;
  margin-bottom: 30px;
}

.usage-examples-section h3 {
  color: #67C23A;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.examples-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 15px;
}

.example-item {
  background: #f0f9eb;
  border-radius: 8px;
  padding: 15px;
  border: 1px solid #e1f3d8;
  transition: all 0.3s;
  cursor: pointer;
}

.example-item:hover {
  background: #e1f3d8;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(103, 194, 58, 0.1);
}

.example-title {
  font-weight: bold;
  color: #67C23A;
  font-size: 14px;
  margin-bottom: 8px;
}

.example-code {
  font-family: 'Consolas', 'Monaco', monospace;
  color: #333;
  font-size: 13px;
  margin-bottom: 8px;
  background: white;
  padding: 8px 10px;
  border-radius: 4px;
  border-left: 3px solid #67C23A;
  overflow-x: auto;
}

.example-description {
  font-size: 12px;
  color: #666;
  line-height: 1.4;
}

/* 注意事项部分 */
.usage-notes {
  background: #fef0f0;
  border-radius: 8px;
  padding: 20px;
  border-left: 4px solid #F56C6C;
  margin-top: 20px;
}

.usage-notes h3 {
  color: #F56C6C;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.notes-content p {
  margin-bottom: 10px;
  line-height: 1.6;
  color: #666;
}

.notes-content ul {
  margin-left: 20px;
  margin-top: 5px;
  margin-bottom: 10px;
}

.notes-content li {
  margin-bottom: 5px;
  color: #666;
  font-size: 13px;
}

.notes-content code {
  background: #fff;
  padding: 2px 6px;
  border-radius: 3px;
  color: #F56C6C;
  font-weight: bold;
  font-size: 12px;
}

/* 滚动条样式 */
.function-help-container::-webkit-scrollbar {
  width: 6px;
}

.function-help-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.function-help-container::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.function-help-container::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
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
  .random-question-container {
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
  
  .function-list {
    flex-direction: column;
  }
  
  .parameter-table >>> .el-table__cell {
    padding: 4px 0;
  }
  
  .functions-grid {
    grid-template-columns: 1fr;
  }
}

/* 在下拉按钮样式 */
.actions .el-dropdown {
  margin-right: 10px;
}

/* 状态提示样式 */
.status-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
  padding: 5px 10px;
  background-color: #f4f4f5;
  border-radius: 4px;
  display: inline-block;
}

.status-draft {
  background-color: #f0f9ff;
  color: #409eff;
  border: 1px solid #d9ecff;
}

.status-published {
  background-color: #f0f9eb;
  color: #67c23a;
  border: 1px solid #e1f3d8;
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