<template>
  <div class="question-template-container">
    <div class="header">
      <h1>填空题模板管理</h1>
      <div class="header-actions">
        <el-button type="primary" icon="el-icon-plus" @click="goToCreatePage">
          创建新模板
        </el-button>
        <el-button icon="el-icon-refresh" @click="loadTemplates">
          刷新列表
        </el-button>
      </div>
    </div>

    <!-- 搜索和筛选区域 -->
    <div class="filter-section">
      <el-card shadow="never" class="filter-card">
        <div class="filter-form">
          <el-form :inline="true" :model="filterForm" label-width="90px">
            <el-form-item label="关键词搜索">
              <el-input
                v-model="filterForm.keyword"
                placeholder="请输入题目内容、备注或标题"
                clearable
                @keyup.enter.native="handleSearch"
                @clear="handleSearch"
                style="width: 300px"
              >
                <el-button slot="append" icon="el-icon-search" @click="handleSearch"></el-button>
              </el-input>
            </el-form-item>
            
            <el-form-item label="难度">
              <el-select
                v-model="filterForm.difficulty"
                placeholder="全部难度"
                clearable
                @change="handleSearch"
                style="width: 150px"
              >
                <el-option label="简单" :value="1"></el-option>
                <el-option label="较易" :value="2"></el-option>
                <el-option label="中等" :value="3"></el-option>
                <el-option label="较难" :value="4"></el-option>
                <el-option label="困难" :value="5"></el-option>
              </el-select>
            </el-form-item>
            
            <el-form-item label="创建者">
              <el-input :disabled="$store.state.User.duty != 2"
                v-model="filterForm.created_by_username"
                placeholder="请输入用户名"
                clearable
                @keyup.enter.native="handleSearch"
                @clear="handleSearch"
                style="width: 150px"
              >
              </el-input>
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="handleSearch">搜索</el-button>
              <el-button @click="resetFilter">重置</el-button>
            </el-form-item>
          </el-form>
        </div>
      </el-card>
    </div>

    <!-- 模板列表 -->
    <div class="template-list-section">
      <el-card shadow="never">
        <div slot="header" class="table-header">
          <span>填空题模板列表</span>
          <span class="total-count">共 {{ totalCount }} 条记录</span>
        </div>
        
        <el-table
          v-loading="loading"
          :data="templateList"
          stripe
          style="width: 100%"
          :default-sort="{ prop: 'created_at', order: 'descending' }"
        >
          <el-table-column
            prop="id"
            label="ID"
            width="80"
            sortable
            :sort-method="sortByNumber"
          >
          </el-table-column>
          
          <el-table-column
            label="题目内容"
            min-width="300"
            sortable
            :sort-method="sortByContent"
          >
            <template slot-scope="scope">
              <div class="content-preview" v-html="formatContent(scope.row.title || scope.row.content)"></div>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="difficulty_display"
            label="难度"
            width="100"
            sortable
            :sort-method="sortByDifficulty"
          >
            <template slot-scope="scope">
              <el-tag
                :type="getDifficultyTagType(scope.row.difficulty)"
                size="small"
              >
                {{ scope.row.difficulty_display }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column
            label="知识点"
            min-width="200"
          >
            <template slot-scope="scope">
              <div v-if="scope.row.knowledge_names">
                <el-tag
                  v-for="(name, index) in scope.row.knowledge_names.split(',')"
                  :key="index"
                  size="mini"
                  style="margin-right: 5px; margin-bottom: 5px;"
                >
                  {{ name }}
                </el-tag>
              </div>
              <span v-else class="empty-text">未设置</span>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="usage_count"
            label="使用次数"
            width="100"
            sortable
            :sort-method="sortByNumber"
          >
            <template slot-scope="scope">
              <span class="usage-count">{{ scope.row.usage_count }}</span>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="created_at"
            label="创建时间"
            width="180"
            sortable
            :sort-method="sortByDate"
          >
            <template slot-scope="scope">
              {{ formatDate(scope.row.created_at) }}
            </template>
          </el-table-column>
          
          <el-table-column
            prop="created_by"
            label="创建者"
            width="120"
            sortable
            :sort-method="sortByNumber"
          >
            <template slot-scope="scope">
              <span v-if="scope.row.created_by === currentUserId" style="color: #409eff; font-weight: bold;">
                我
              </span>
              <span v-else-if="scope.row.created_by_username" class="created-by">
                {{ scope.row.created_by_username }}
                <el-tag v-if="scope.row.created_by_head_img" size="mini" type="info">
                  <el-avatar
                    :size="20"
                    :src="scope.row.created_by_head_img"
                    style="vertical-align: middle; margin-right: 5px;"
                  ></el-avatar>
                </el-tag>
              </span>
              <span v-else class="empty-text">未知</span>
            </template>
          </el-table-column>
          
          <el-table-column
            label="操作"
            width="150"
            fixed="right"
          >
            <template slot-scope="scope">
              <el-button
                type="primary"
                size="mini"
                @click="showTemplateDetail(scope.row)"
              >
                查看
              </el-button>
              <el-button
                type="danger"
                size="mini"
                @click="handleDelete(scope.row)"
                :disabled="scope.row.created_by !== currentUserId"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        
        <!-- 分页 -->
        <div class="pagination-section">
          <el-pagination
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
            :current-page="pagination.currentPage"
            :page-sizes="[10, 20, 30, 50]"
            :page-size="pagination.pageSize"
            layout="total, sizes, prev, pager, next, jumper"
            :total="totalCount"
          >
          </el-pagination>
        </div>
      </el-card>
    </div>

    <!-- 模板详情弹窗 -->
    <el-dialog
      :visible.sync="detailDialogVisible"
      :title="detailDialogTitle"
      width="900px"
      custom-class="template-detail-dialog"
      @close="closeDetailDialog"
    >
      <div v-loading="detailLoading" class="detail-content">
        <!-- 基本信息 -->
        <div class="detail-section">
          <h3 class="section-title">基本信息</h3>
          <div class="section-content">
            <el-row :gutter="20">
              <el-col :span="12">
                <div class="info-item">
                  <span class="info-label">模板ID：</span>
                  <span class="info-value">{{ currentTemplate.id }}</span>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="info-item">
                  <span class="info-label">创建者：</span>
                  <span v-if="currentTemplate.created_by === currentUserId" class="info-value" style="color: #409eff; font-weight: bold;">
                    我
                    <el-avatar
                      v-if="currentTemplate.created_by_head_img"
                      :size="30"
                      :src="currentTemplate.created_by_head_img"
                      style="vertical-align: middle; margin-left: 10px;"
                    ></el-avatar>
                  </span>
                  <span v-else-if="currentTemplate.created_by_username" class="info-value">
                    {{ currentTemplate.created_by_username }}
                    <el-avatar
                      v-if="currentTemplate.created_by_head_img"
                      :size="30"
                      :src="currentTemplate.created_by_head_img"
                      style="vertical-align: middle; margin-left: 10px;"
                    ></el-avatar>
                  </span>
                  <span v-else class="info-value">未知</span>
                </div>
              </el-col>
            </el-row>
            <el-row :gutter="20">
              <el-col :span="12">
                <div class="info-item">
                  <span class="info-label">创建时间：</span>
                  <span class="info-value">{{ formatDate(currentTemplate.created_at) }}</span>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="info-item">
                  <span class="info-label">更新时间：</span>
                  <span class="info-value">{{ formatDate(currentTemplate.updated_at) }}</span>
                </div>
              </el-col>
            </el-row>
            <el-row :gutter="20">
              <el-col :span="12">
                <div class="info-item">
                  <span class="info-label">难度：</span>
                  <el-tag :type="getDifficultyTagType(currentTemplate.difficulty)" size="small">
                    {{ currentTemplate.difficulty_display }}
                  </el-tag>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="info-item">
                  <span class="info-label">使用次数：</span>
                  <span class="info-value">{{ currentTemplate.usage_count }}</span>
                </div>
              </el-col>
            </el-row>
            <el-row :gutter="20" v-if="currentTemplate.remark">
              <el-col :span="24">
                <div class="info-item">
                  <span class="info-label">备注：</span>
                  <span class="info-value">{{ currentTemplate.remark }}</span>
                </div>
              </el-col>
            </el-row>
          </div>
        </div>
        
        <!-- 知识点 -->
        <div class="detail-section" v-if="currentTemplate.knowledge_names">
          <h3 class="section-title">关联知识点</h3>
          <div class="section-content">
            <el-tag
              v-for="(name, index) in currentTemplate.knowledge_names.split(',')"
              :key="index"
              type="info"
              style="margin-right: 10px; margin-bottom: 10px;"
            >
              {{ name }}
            </el-tag>
          </div>
        </div>
        
        <!-- 题目内容 -->
        <div class="detail-section">
          <h3 class="section-title">题目内容</h3>
          <div class="section-content">
            <div class="content-display" v-html="renderContent(currentTemplate.content)"></div>
            
            <!-- 题目图片 -->
            <div v-if="currentTemplate.question_image" class="question-image">
              <div class="image-label">题目配图：</div>
              <el-image
                :src="currentTemplate.question_image"
                :preview-src-list="[currentTemplate.question_image]"
                style="max-width: 300px; max-height: 200px;"
                fit="contain"
              >
                <div slot="error" class="image-error">
                  <i class="el-icon-picture-outline"></i>
                  图片加载失败
                </div>
              </el-image>
            </div>
          </div>
        </div>
        
        <!-- 填空答案 -->
        <div class="detail-section" v-if="currentTemplate.correct_answer && currentTemplate.correct_answer.length > 0">
          <h3 class="section-title">正确答案</h3>
          <div class="section-content">
            <div class="answer-list">
              <div v-for="(answer, index) in currentTemplate.correct_answer" :key="index" class="answer-item">
                <div class="answer-label">填空 {{ index + 1 }}：</div>
                <div class="answer-content" v-html="renderAnswer(answer)"></div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 统计信息 -->
        <div class="detail-section">
          <h3 class="section-title">统计信息</h3>
          <div class="section-content">
            <el-row :gutter="20">
              <el-col :span="12">
                <div class="stat-item">
                  <div class="stat-label">填空数量</div>
                  <div class="stat-value">{{ currentTemplate.blank_count || 0 }}</div>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="stat-item">
                  <div class="stat-label">答案数量</div>
                  <div class="stat-value">{{ currentTemplate.answer_count || 0 }}</div>
                </div>
              </el-col>
            </el-row>
          </div>
        </div>
      </div>
      
      <div slot="footer" class="dialog-footer">
        <el-button @click="detailDialogVisible = false" type="primary">关闭</el-button>
        <el-button
          type="success"
          @click="editTemplate(currentTemplate)"
        >
          编辑
        </el-button>
        <el-button
          type="danger"
          @click="handleDelete(currentTemplate)"
          :disabled="currentTemplate.created_by !== currentUserId"
        >
          删除
        </el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default {
  name: 'QuestionTemplateList',
  data() {
    return {
      // 当前用户ID
      currentUserId: null,
      
      // 模板列表（当前页数据）
      templateList: [],
      
      // 筛选表单
      filterForm: {
        keyword: '',
        difficulty: null,
        created_by_username: ''
      },
      
      // 加载状态
      loading: false,
      
      // 分页
      pagination: {
        currentPage: 1,
        pageSize: 20
      },
      
      // 总数
      totalCount: 0,
      
      // 详情弹窗
      detailDialogVisible: false,
      detailDialogTitle: '填空题模板详情',
      detailLoading: false,
      currentTemplate: {}
    };
  },
  computed: {
    // 计算请求参数
    requestParams() {
      const params = {
        page: this.pagination.currentPage,
        page_size: this.pagination.pageSize
      };
      
      if (this.filterForm.keyword) {
        params.keyword = this.filterForm.keyword;
      }
      
      if (this.filterForm.difficulty !== null) {
        params.difficulty = this.filterForm.difficulty;
      }
      
      if (this.filterForm.created_by_username) {
        params.created_by_username = this.filterForm.created_by_username;
      }
      
      return params;
    }
  },
  mounted() {
    this.currentUserId = this.$store.state.User.uid;
    this.loadTemplates();
  },
  methods: {
    // 加载模板
    async loadTemplates() {
      try {
        this.loading = true;
        
        const response = await this.$axios.get('/blank-normal/list', {
          params: this.requestParams
        });
        
        console.log('加载模板数据:', response.data);
        
        if (response.data && Array.isArray(response.data)) {
          this.templateList = response.data;
          // 由于后端返回的是当前页数据，totalCount 可能不在响应中
          // 如果需要显示总条数，可能需要后端返回，这里暂时使用当前页条数
          this.totalCount = response.data.length;
          
          // this.$message.success(`成功加载 ${this.templateList.length} 条模板数据`);
        } else {
          this.templateList = [];
          this.totalCount = 0;
          this.$message.warning('没有找到模板数据');
        }
        
      } catch (error) {
        console.error('加载模板列表失败:', error);
        this.$message.error('加载模板列表失败');
        this.templateList = [];
        this.totalCount = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 搜索
    handleSearch() {
      this.pagination.currentPage = 1; // 搜索时重置到第一页
      this.loadTemplates();
    },
    
    // 重置筛选条件
    resetFilter() {
      this.filterForm = {
        keyword: '',
        difficulty: null,
        created_by_username: ''
      };
      this.pagination.currentPage = 1;
      this.loadTemplates();
    },
    
    // 分页大小改变
    handleSizeChange(pageSize) {
      this.pagination.pageSize = pageSize;
      this.pagination.currentPage = 1; // 改变每页数量时回到第一页
      this.loadTemplates();
    },
    
    // 当前页改变
    handleCurrentChange(currentPage) {
      this.pagination.currentPage = currentPage;
      this.loadTemplates();
    },
    
    // 格式化日期
    formatDate(dateString) {
      if (!dateString) return '未知';
      const date = new Date(dateString);
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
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
    
    // 格式化表格中的内容（预览）
    formatContent(content) {
      if (!content) return '';
      
      // 去除HTML标签
      let text = content.replace(/<[^>]+>/g, '');
      
      // 截断过长的内容
      if (text.length > 100) {
        text = text.substring(0, 100) + '...';
      }
      
      // 将LaTeX公式转为纯文本显示
      text = text.replace(/\$([^$]+)\$/g, '[公式]');
      text = text.replace(/\$\$([^$]+)\$\$/g, '[公式]');
      
      return text;
    },
    
    // 渲染LaTeX公式
    renderLaTeX(content, displayMode = false) {
      if (!content) return '';
      
      try {
        return katex.renderToString(content, {
          throwOnError: false,
          displayMode: displayMode
        });
      } catch (error) {
        console.error('LaTeX渲染错误:', error);
        return `<span class="formula-error">${content}</span>`;
      }
    },
    
    // 渲染题目内容（包含公式）
    renderContent(content) {
      if (!content) return '';
      
      let result = content;
      
      // 处理块级公式：$$...$$
      result = result.replace(/\$\$([^$]+)\$\$/g, (match, formula) => {
        return this.renderLaTeX(formula, true);
      });
      
      // 处理行内公式：$...$
      result = result.replace(/\$([^$]+)\$/g, (match, formula) => {
        return this.renderLaTeX(formula, false);
      });
      
      // 高亮填空位置
      result = result.replace(/_{6}/g, '<span class="blank-highlight">______</span>');
      
      return result;
    },
    
    // 渲染答案
    renderAnswer(answer) {
      if (!answer) return '';
      
      let result = answer;
      
      // 处理块级公式
      result = result.replace(/\$\$([^$]+)\$\$/g, (match, formula) => {
        return this.renderLaTeX(formula, true);
      });
      
      // 处理行内公式
      result = result.replace(/\$([^$]+)\$/g, (match, formula) => {
        return this.renderLaTeX(formula, false);
      });
      
      return result;
    },
    
    // 显示模板详情
    async showTemplateDetail(template) {
      this.detailLoading = true;
      try {
        // 从后端获取完整详情
        const response = await this.$axios.get(`/blank-normal/detail/${template.id}`);
        this.currentTemplate = response.data;
        
        this.detailDialogTitle = `填空题模板详情 (ID: ${this.currentTemplate.id})`;
        this.detailDialogVisible = true;
      } catch (error) {
        console.error('获取模板详情失败:', error);
        this.$message.error('获取模板详情失败');
      } finally {
        this.detailLoading = false;
      }
    },
    
    // 关闭详情弹窗
    closeDetailDialog() {
      this.currentTemplate = {};
    },
    
    // 编辑模板
    editTemplate(template) {
      this.$router.push({
        path: '/manage/edit-blank-normal',
        query: { id: template.id }
      });
    },
    
    // 删除模板
    handleDelete(template) {
      if (template.created_by !== this.currentUserId) {
        this.$message.warning('您只能删除自己创建的模板');
        return;
      }
      
      this.$confirm('确定要删除这个模板吗？此操作不可撤销。', '确认删除', {
        type: 'warning',
        confirmButtonText: '确定删除',
        cancelButtonText: '取消'
      }).then(async () => {
        try {
          const response = await this.$axios.delete(
            `/blank-normal/delete/${template.id}`
          );
          
          if (response.data && response.data.success) {
            this.$message.success('删除成功');
            
            // 重新加载数据
            this.loadTemplates();
            
            // 如果正在查看详情，关闭详情弹窗
            if (this.detailDialogVisible && this.currentTemplate.id === template.id) {
              this.detailDialogVisible = false;
            }
          } else {
            this.$message.error('删除失败');
          }
        } catch (error) {
          console.error('删除模板失败:', error);
          this.$message.error('删除模板失败');
        }
      }).catch(() => {
        // 用户取消删除
      });
    },
    
    // 前往创建页面
    goToCreatePage() {
      this.$router.push('/manage/create-blank-normal');
    },
    
    // 自定义排序方法
    sortByNumber(a, b, prop) {
      return (a[prop] || 0) - (b[prop] || 0);
    },
    
    sortByDate(a, b, prop) {
      const dateA = a[prop] ? new Date(a[prop]).getTime() : 0;
      const dateB = b[prop] ? new Date(b[prop]).getTime() : 0;
      return dateA - dateB;
    },
    
    sortByContent(a, b) {
      const textA = a.content ? a.content.replace(/<[^>]+>/g, '') : '';
      const textB = b.content ? b.content.replace(/<[^>]+>/g, '') : '';
      return textA.localeCompare(textB);
    },
    
    sortByDifficulty(a, b) {
      return a.difficulty - b.difficulty;
    }
  }
};
</script>

<style scoped>
.question-template-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 84px);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header h1 {
  margin: 0;
  font-size: 24px;
  color: #303133;
}

.filter-section {
  margin-bottom: 20px;
}

.filter-card {
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.template-list-section {
  margin-bottom: 20px;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.total-count {
  font-size: 14px;
  color: #909399;
}

.content-preview {
  line-height: 1.5;
  max-height: 60px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.usage-count {
  font-weight: bold;
  color: #409eff;
}

.empty-text {
  color: #c0c4cc;
  font-style: italic;
}

.pagination-section {
  margin-top: 20px;
  text-align: right;
}

/* 详情弹窗样式 */
.detail-content {
  max-height: 70vh;
  overflow-y: auto;
  padding-right: 10px;
}

.detail-section {
  margin-bottom: 24px;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 20px;
}

.detail-section:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.section-title {
  font-size: 16px;
  color: #303133;
  margin: 0 0 15px 0;
  font-weight: 600;
  padding-left: 8px;
  border-left: 4px solid #409eff;
}

.section-content {
  padding-left: 12px;
}

.info-item {
  margin-bottom: 12px;
  display: flex;
  align-items: center;
}

.info-label {
  font-weight: 500;
  color: #606266;
  min-width: 80px;
}

.info-value {
  color: #303133;
  flex: 1;
}

.content-display {
  line-height: 1.8;
  font-size: 15px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.content-display >>> .blank-highlight {
  background-color: #fff3cd;
  color: #856404;
  padding: 2px 6px;
  border-radius: 3px;
  font-weight: bold;
  margin: 0 2px;
}

.content-display >>> .formula-error {
  color: #f56c6c;
  background-color: #fef0f0;
  padding: 2px 4px;
  border-radius: 3px;
  font-family: monospace;
}

.question-image {
  margin-top: 20px;
}

.image-label {
  font-weight: 500;
  color: #606266;
  margin-bottom: 8px;
}

.image-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #c0c4cc;
  font-size: 14px;
  height: 200px;
}

.answer-list {
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.answer-item {
  display: flex;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px dashed #dcdfe6;
}

.answer-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.answer-label {
  font-weight: 500;
  color: #606266;
  min-width: 80px;
}

.answer-content {
  flex: 1;
  line-height: 1.6;
}

.answer-content >>> .formula-error {
  color: #f56c6c;
  background-color: #fef0f0;
  padding: 2px 4px;
  border-radius: 3px;
  font-family: monospace;
}

.stat-item {
  text-align: center;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.stat-label {
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #409eff;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}
</style>

<style>
/* 全局样式，用于公式渲染 */
.katex {
  font-size: 1.1em;
}

.katex-display {
  overflow: auto hidden;
  margin: 1em 0;
  padding: 0.5em 0;
}

.template-detail-dialog .el-dialog__body {
  padding-top: 10px;
}
</style>