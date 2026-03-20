<template>
  <div class="knowledge-management">
    <!-- 顶部操作栏 -->
    <div class="header">
      <div class="header-left">
        <h1><i class="el-icon-notebook-1"></i> 知识点管理</h1>
        <div class="header-tips">
          <el-tag type="info" size="small">知识结构树</el-tag>
          <span class="tip-text">最多支持三级知识点结构</span>
        </div>
      </div>
      <div class="header-right">
        <el-button 
          type="primary" 
          icon="el-icon-plus" 
          @click="showCreateDialog"
          :loading="creating"
        >
          新增知识点
        </el-button>
        <el-button 
          icon="el-icon-refresh" 
          @click="refreshList"
          :loading="refreshing"
        >
          刷新
        </el-button>
      </div>
    </div>
    
    <!-- 搜索和筛选区域 -->
    <el-card class="search-card" shadow="never">
      <div class="search-container">
        <div class="search-inputs">
          <el-input
            v-model="searchKeyword"
            placeholder="输入知识点名称或描述搜索"
            clearable
            prefix-icon="el-icon-search"
            style="width: 320px"
            @clear="handleSearch"
            @keyup.enter.native="handleSearch"
          />
          
          <el-select
            v-model="levelFilter"
            placeholder="全部层级"
            clearable
            style="margin-left: 12px; width: 140px"
            @change="handleLevelChange"
          >
            <el-option
              v-for="level in levels"
              :key="level.value"
              :label="level.label"
              :value="level.value"
            />
          </el-select>
          
          <el-button
            type="primary"
            @click="handleSearch"
            style="margin-left: 12px"
            :loading="searching"
          >
            搜索
          </el-button>
          
          <el-button
            @click="clearSearch"
            style="margin-left: 8px"
          >
            重置
          </el-button>
        </div>
        
        <div class="search-stats" v-if="hasSearchResult">
          <el-tag type="info" size="small">
            共找到 {{ filteredCount }} 个知识点
          </el-tag>
          <el-button
            type="text"
            @click="clearSearch"
            style="margin-left: 8px"
            size="small"
          >
            显示全部
          </el-button>
        </div>
      </div>
    </el-card>
    
    <!-- 知识点表格 -->
    <el-card class="table-card" shadow="never">
      <div class="table-container">
        <el-table
          :data="filteredKnowledgePoints"
          v-loading="loading"
          element-loading-text="加载中..."
          element-loading-spinner="el-icon-loading"
          element-loading-background="rgba(255, 255, 255, 0.8)"
          style="width: 100%"
          row-key="id"
          :tree-props="{children: 'children', hasChildren: 'hasChildren'}"
          default-expand-all
          :empty-text="emptyText"
        >
          <el-table-column prop="name" label="知识点名称" min-width="240" fixed>
            <template slot-scope="{ row }">
              <div class="knowledge-name-cell">
                <div 
                  class="knowledge-name" 
                  :style="{ paddingLeft: (row.level - 1) * 24 + 'px' }"
                >
                  <div class="knowledge-icon">
                    <i v-if="row.children && row.children.length" class="el-icon-folder-opened folder-icon"></i>
                    <i v-else class="el-icon-document file-icon"></i>
                  </div>
                  <div class="name-content">
                    <div class="name-text">{{ row.name }}</div>
                    <div v-if="row.description" class="name-desc">
                      {{ row.description }}
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="level" label="创建者" width="100" align="center">
            <template slot-scope="{ row }">
              {{ row.created_by_name }}
            </template>
          </el-table-column>

          <el-table-column prop="level" label="层级" width="100" align="center">
            <template slot-scope="{ row }">
              <el-tag 
                :type="levelTagTypes[row.level - 1]"
                size="small"
                effect="light"
              >
                <i :class="levelIcons[row.level - 1]"></i>
                {{ levelLabels[row.level - 1] }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column prop="created_at" label="创建时间" width="160" align="center">
            <template slot-scope="{ row }">
              <div class="time-cell">
                <div>{{ formatDate(row.created_at) }}</div>
                <div class="time-label">创建</div>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column prop="updated_at" label="更新时间" width="160" align="center">
            <template slot-scope="{ row }">
              <div class="time-cell">
                <div>{{ formatDate(row.updated_at) }}</div>
                <div class="time-label">更新</div>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column label="操作" width="200" align="center" fixed="right">
            <template slot-scope="{ row }">
              <div class="action-buttons">
                <el-tooltip content="编辑" placement="top">
                  <el-button
                    type="primary"
                    icon="el-icon-edit"
                    circle
                    size="mini"
                    @click="handleEdit(row)"
                  />
                </el-tooltip>
                
                <el-tooltip content="删除" placement="top">
                  <el-button
                    type="danger"
                    icon="el-icon-delete"
                    circle
                    size="mini"
                    @click="handleDelete(row)"
                    :loading="deletingId === row.id"
                  />
                </el-tooltip>
                
                <el-tooltip 
                  :content="row.level === 1 ? '添加二级知识点' : '添加三级知识点'" 
                  placement="top"
                >
                  <el-button
                    type="success"
                    icon="el-icon-plus"
                    circle
                    size="mini"
                    v-if="row.level < 3"
                    @click="showCreateChildDialog(row)"
                  />
                </el-tooltip>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>
    
    <!-- 新增/编辑知识点对话框 -->
    <el-dialog
      :title="dialogTitle"
      :visible.sync="showDialog"
      width="600px"
      :close-on-click-modal="false"
      @closed="handleDialogClosed"
    >
      <el-form
        ref="knowledgeForm"
        :model="currentKnowledge"
        :rules="rules"
        label-width="100px"
        class="knowledge-form"
      >
        <el-form-item label="知识点名称" prop="name">
          <el-input
            v-model="currentKnowledge.name"
            placeholder="请输入知识点名称"
            maxlength="64"
            show-word-limit
            :disabled="submitting"
          />
        </el-form-item>
        
        <el-form-item 
          v-if="showParentSelector"
          label="上级知识点" 
          prop="parent_id"
        >
          <el-cascader
            v-model="currentKnowledge.parentPath"
            :options="parentOptions"
            :props="cascaderProps"
            placeholder="请选择上级知识点"
            clearable
            filterable
            style="width: 100%"
            :disabled="submitting"
            :show-all-levels="false"
          />
        </el-form-item>
        
        <el-form-item label="知识点描述" prop="description">
          <el-input
            v-model="currentKnowledge.description"
            type="textarea"
            :rows="4"
            placeholder="请输入知识点描述（可选）"
            maxlength="200"
            show-word-limit
            :disabled="submitting"
          />
        </el-form-item>
        
        <div v-if="isEditing" class="form-info">
          <div class="info-item">
            <span class="info-label">当前层级：</span>
            <el-tag :type="levelTagTypes[currentKnowledge.level - 1]" size="small">
              {{ levelLabels[currentKnowledge.level - 1] }}
            </el-tag>
          </div>
          <div v-if="currentKnowledge.parent_id" class="info-item">
            <span class="info-label">当前父级：</span>
            <span class="info-value">{{ getParentName(currentKnowledge.parent_id) }}</span>
          </div>
          <div v-if="!showParentSelector && isEditing" class="info-item">
            <span class="info-label">层级说明：</span>
            <span class="info-value">三级知识点不能修改上级</span>
          </div>
        </div>
      </el-form>
      
      <div slot="footer" class="dialog-footer">
        <el-button 
          @click="showDialog = false" 
          :disabled="submitting"
        >
          取 消
        </el-button>
        <el-button 
          type="primary" 
          @click="saveKnowledge"
          :loading="submitting"
        >
          确 定
        </el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { format } from 'date-fns';
import { debounce } from 'lodash';
import { 
  getAllKnowledgePoints,
  getKnowledgePointsFlat,
  getKnowledgePoint,
  createKnowledgePoint,
  updateKnowledgePoint,
  deleteKnowledgePoint 
} from '@/api/knowledge';

export default {
  name: 'KnowledgePointManagement',
  data() {
    return {
      // 知识点数据
      knowledgePoints: [],
      allKnowledgePoints: [],
      loading: false,
      searching: false,
      refreshing: false,
      creating: false,
      
      // 搜索条件
      searchKeyword: '',
      levelFilter: null,
      hasSearch: false,
      
      // 层级配置
      levels: [
        { value: 1, label: '一级知识点' },
        { value: 2, label: '二级知识点' },
        { value: 3, label: '三级知识点' }
      ],
      levelLabels: ['一级', '二级', '三级'],
      levelTagTypes: ['primary', 'success', 'warning'],
      levelIcons: ['el-icon-star-on', 'el-icon-star-off', 'el-icon-star-off'],
      
      // 对话框相关
      showDialog: false,
      dialogTitle: '新增知识点',
      isEditing: false,
      submitting: false,
      deletingId: null,
      
      // 当前操作的知识点
      currentKnowledge: {
        id: null,
        name: '',
        description: '',
        parent_id: null,
        parentPath: null,
        level: null
      },
      
      // 表单验证规则
      rules: {
        name: [
          { required: true, message: '请输入知识点名称', trigger: 'blur' },
          { min: 2, max: 64, message: '长度在 2 到 64 个字符', trigger: 'blur' }
        ]
      },
      
      // 级联选择器配置
      cascaderProps: {
        value: 'id',
        label: 'name',
        children: 'children',
        checkStrictly: true,
        emitPath: false,
        expandTrigger: 'hover'
      },
      
      // 上级知识点选项
      parentOptions: [],
      
      // 扁平知识点列表
      flatKnowledgeList: [],
      
      // 缓存父级名称
      parentNameCache: new Map()
    };
  },
  computed: {
    // 是否显示上级知识点选择器
    showParentSelector() {
      if (!this.isEditing) {
        // 新增时都显示
        return true;
      }
      // 编辑时，只有一级和二级知识点显示
      return this.currentKnowledge.level < 3;
    },
    
    // 前端筛选后的知识点
    filteredKnowledgePoints() {
      if (!this.searchKeyword && !this.levelFilter) {
        return this.knowledgePoints;
      }
      
      const searchKey = this.searchKeyword.toLowerCase();
      const levelFilter = this.levelFilter;
      
      const filterTree = (nodes) => {
        if (!nodes || !nodes.length) return [];
        
        return nodes.reduce((result, node) => {
          // 检查当前节点是否匹配
          const nameMatch = !searchKey || 
            node.name.toLowerCase().includes(searchKey);
          const descMatch = !searchKey || 
            (node.description && node.description.toLowerCase().includes(searchKey));
          const levelMatch = !levelFilter || node.level === levelFilter;
          
          const matches = (nameMatch || descMatch) && levelMatch;
          
          // 递归过滤子节点
          const children = filterTree(node.children);
          
          // 如果当前节点匹配或有子节点匹配，则保留
          if (matches || children.length > 0) {
            const newNode = { ...node };
            if (children.length > 0) {
              newNode.children = children;
            } else if (node.children) {
              // 如果没有匹配的子节点，但当前节点匹配，仍然显示子节点
              newNode.children = node.children;
            }
            result.push(newNode);
          }
          
          return result;
        }, []);
      };
      
      return filterTree(this.knowledgePoints);
    },
    
    // 筛选结果数量
    filteredCount() {
      const countNodes = (nodes) => {
        if (!nodes || !nodes.length) return 0;
        return nodes.reduce((total, node) => {
          return total + 1 + countNodes(node.children);
        }, 0);
      };
      return countNodes(this.filteredKnowledgePoints);
    },
    
    // 是否有搜索结果
    hasSearchResult() {
      return this.searchKeyword || this.levelFilter;
    },
    
    // 空数据提示文本
    emptyText() {
      if (this.loading) return '';
      if (this.hasSearchResult) {
        return '没有找到匹配的知识点';
      }
      return '暂无知识点数据';
    }
  },
  created() {
    // 防抖搜索
    this.debouncedSearch = debounce(this.handleSearch, 500);
  },
  mounted() {
    this.fetchAllKnowledgePoints();
  },
  methods: {
    // 获取所有知识点
    async fetchAllKnowledgePoints() {
      this.loading = true;
      try {
        const response = await getAllKnowledgePoints();
        
        this.knowledgePoints = response.data || [];
        this.allKnowledgePoints = [...this.knowledgePoints];
        
        // 更新扁平列表
        this.updateFlatKnowledgeList();
        
        // 构建级联选择器选项
        this.buildParentOptions();
        
        // 清除缓存
        this.parentNameCache.clear();
        
      } catch (error) {
        console.error('获取知识点列表失败:', error);
        this.$message.error(`获取知识点列表失败: ${error.response?.data?.error || error.message}`);
      } finally {
        this.loading = false;
        this.refreshing = false;
        this.searching = false;
      }
    },
    
    // 获取扁平知识点列表
    async fetchFlatKnowledgePoints() {
      try {
        const response = await getKnowledgePointsFlat();
        this.flatKnowledgeList = response.data || [];
        this.buildParentOptions();
      } catch (error) {
        console.warn('获取扁平知识点列表失败:', error);
      }
    },
    
    // 更新扁平知识点列表
    updateFlatKnowledgeList() {
      const flatten = (items) => {
        if (!Array.isArray(items)) {
          return [];
        }
        
        return items.reduce((acc, item) => {
          acc.push({
            id: item.id,
            name: item.name,
            level: item.level,
            parent_id: item.parent_id
          });
          if (item.children && item.children.length) {
            acc = acc.concat(flatten(item.children));
          }
          return acc;
        }, []);
      };
      this.flatKnowledgeList = flatten(this.knowledgePoints);
    },
    
    // 构建级联选择器选项
    buildParentOptions() {
      if (!Array.isArray(this.flatKnowledgeList)) {
        this.parentOptions = [];
        return;
      }
      
      const buildTree = (items, parentId = null) => {
        if (!Array.isArray(items)) {
          return [];
        }
        
        return items
          .filter(item => item.level < 3)
          .filter(item => item.parent_id === parentId)
          .map(item => {
            const node = {
              id: item.id,
              name: item.name,
              children: buildTree(items, item.id)
            };
            return node;
          });
      };
      
      this.parentOptions = buildTree(this.flatKnowledgeList);
    },
    
    // 获取父级名称
    getParentName(parentId) {
      if (!parentId) return '无';
      
      if (this.parentNameCache.has(parentId)) {
        return this.parentNameCache.get(parentId);
      }
      
      const parent = this.flatKnowledgeList.find(item => item.id === parentId);
      if (parent) {
        this.parentNameCache.set(parentId, parent.name);
        return parent.name;
      }
      
      return '未知';
    },
    
    // 格式化日期
    formatDate(dateString) {
      if (!dateString) return '';
      try {
        return format(new Date(dateString), 'yyyy-MM-dd HH:mm');
      } catch (error) {
        console.error('日期格式化失败:', error, dateString);
        return dateString;
      }
    },
    
    // 处理搜索
    handleSearch() {
      this.searching = true;
      this.hasSearch = true;
      this.$nextTick(() => {
        this.searching = false;
      });
    },
    
    // 处理层级筛选变化
    handleLevelChange() {
      this.handleSearch();
    },
    
    // 清空搜索
    clearSearch() {
      this.searchKeyword = '';
      this.levelFilter = null;
      this.hasSearch = false;
    },
    
    // 刷新列表
    async refreshList() {
      this.refreshing = true;
      this.clearSearch();
      await this.fetchAllKnowledgePoints();
      this.$message.success('数据已刷新');
    },
    
    // 显示创建对话框
    showCreateDialog() {
      this.dialogTitle = '新增知识点';
      this.isEditing = false;
      this.currentKnowledge = {
        id: null,
        name: '',
        description: '',
        parent_id: null,
        parentPath: null,
        level: null
      };
      this.showDialog = true;
      this.$nextTick(() => {
        this.$refs.knowledgeForm?.clearValidate();
      });
    },
    
    // 显示创建子知识点对话框
    showCreateChildDialog(parent) {
      this.dialogTitle = parent.level === 1 ? '新增二级知识点' : '新增三级知识点';
      this.isEditing = false;
      this.currentKnowledge = {
        id: null,
        name: '',
        description: '',
        parent_id: parent.id,
        parentPath: parent.id,
        level: parent.level + 1
      };
      this.showDialog = true;
      this.$nextTick(() => {
        this.$refs.knowledgeForm?.clearValidate();
      });
    },
    
    // 处理编辑
    async handleEdit(knowledge) {
      this.dialogTitle = '编辑知识点';
      this.isEditing = true;
      
      try {
        const response = await getKnowledgePoint(knowledge.id);
        const data = response.data;
        
        this.currentKnowledge = {
          id: data.id,
          name: data.name,
          description: data.description || '',
          parent_id: data.parent_id,
          parentPath: data.parent_id || null,
          level: data.level
        };
        
        this.showDialog = true;
      } catch (error) {
        console.error('获取知识点详情失败:', error);
        this.$message.error(`获取知识点详情失败: ${error.response?.data?.error || error.message}`);
      }
    },
    
    // 保存知识点
    async saveKnowledge() {
      this.$refs.knowledgeForm.validate(async (valid) => {
        if (!valid) return;
        
        this.submitting = true;
        
        try {
          // 构建保存数据
          const data = {
            name: this.currentKnowledge.name,
            description: this.currentKnowledge.description || ''
          };
          
          if (!this.isEditing) {
            // 新增知识点
            let parentId = null;
            if (this.currentKnowledge.parentPath) {
              // 如果 parentPath 是数组，取最后一个
              if (Array.isArray(this.currentKnowledge.parentPath) && this.currentKnowledge.parentPath.length > 0) {
                parentId = this.currentKnowledge.parentPath[this.currentKnowledge.parentPath.length - 1];
              } else if (Array.isArray(this.currentKnowledge.parentPath) && this.currentKnowledge.parentPath.length === 0) {
                parentId = null;
              } else {
                parentId = this.currentKnowledge.parentPath;
              }
            }
            data.parent_id = parentId;
            
            await createKnowledgePoint(data);
            this.$message.success('知识点添加成功');
          } else {
            // 编辑知识点
            if (this.currentKnowledge.level === 3) {
              // 三级知识点：保持原有的 parent_id
              data.parent_id = this.currentKnowledge.parent_id;
            } else {
              // 一级或二级知识点：使用用户选择的 parent_id
              let parentId = null;
              if (this.currentKnowledge.parentPath) {
                // 如果 parentPath 是数组，取最后一个
                if (Array.isArray(this.currentKnowledge.parentPath) && this.currentKnowledge.parentPath.length > 0) {
                  parentId = this.currentKnowledge.parentPath[this.currentKnowledge.parentPath.length - 1];
                } else if (Array.isArray(this.currentKnowledge.parentPath) && this.currentKnowledge.parentPath.length === 0) {
                  parentId = null;
                } else {
                  parentId = this.currentKnowledge.parentPath;
                }
              }
              data.parent_id = parentId;
            }
            
            await updateKnowledgePoint(this.currentKnowledge.id, data);
            this.$message.success('知识点更新成功');
          }
          
          this.showDialog = false;
          await this.fetchAllKnowledgePoints();
          await this.fetchFlatKnowledgePoints();
          
        } catch (error) {
          console.error('保存知识点失败:', error);
          this.$message.error(`保存失败: ${error.response?.data?.error || error.message}`);
        } finally {
          this.submitting = false;
        }
      });
    },
    
    // 处理删除
    handleDelete(knowledge) {
      this.$confirm(
        `确定要删除知识点 "${knowledge.name}" 吗？`,
        '删除确认',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
          beforeClose: async (action, instance, done) => {
            if (action === 'confirm') {
              instance.confirmButtonLoading = true;
              await this.deleteKnowledge(knowledge.id);
              instance.confirmButtonLoading = false;
              done();
            } else {
              done();
            }
          }
        }
      ).catch(() => {});
    },
    
    // 删除知识点
    async deleteKnowledge(id) {
      this.deletingId = id;
      try {
        // 检查是否有子知识点
        const hasChildren = this.flatKnowledgeList.some(
          item => item.parent_id === id
        );
        
        if (hasChildren) {
          this.$message.warning('请先删除子知识点');
          return;
        }
        
        await deleteKnowledgePoint(id);
        this.$message.success('删除成功');
        
        await this.fetchAllKnowledgePoints();
        await this.fetchFlatKnowledgePoints();
        
      } catch (error) {
        console.error('删除知识点失败:', error);
        this.$message.error(`删除失败: ${error.response?.data?.error || error.message}`);
        throw error;
      } finally {
        this.deletingId = null;
      }
    },
    
    // 对话框关闭时的处理
    handleDialogClosed() {
      this.$refs.knowledgeForm?.clearValidate();
      this.isEditing = false;
      this.submitting = false;
    }
  }
};
</script>

<style scoped>
.knowledge-management {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

/* 顶部操作栏样式 */
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 0 8px;
}

.header-left h1 {
  font-size: 24px;
  color: #303133;
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-left h1 i {
  color: #409EFF;
}

.header-tips {
  display: flex;
  align-items: center;
  gap: 12px;
}

.tip-text {
  font-size: 13px;
  color: #909399;
}

.header-right {
  display: flex;
  gap: 12px;
}

/* 搜索卡片样式 */
.search-card {
  margin-bottom: 20px;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.search-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.search-inputs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.search-stats {
  display: flex;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}

/* 表格卡片样式 */
.table-card {
  border-radius: 8px;
  border: 1px solid #ebeef5;
  min-height: 400px;
}

.table-container {
  min-height: 400px;
}

/* 知识点名称单元格样式 */
.knowledge-name-cell {
  padding: 8px 0;
}

.knowledge-name {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  transition: all 0.3s ease;
}

.knowledge-name:hover {
  transform: translateX(4px);
}

.knowledge-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
}

.folder-icon {
  font-size: 20px;
  color: #409EFF;
}

.file-icon {
  font-size: 20px;
  color: #67C23A;
}

.name-content {
  flex: 1;
  min-width: 0;
}

.name-text {
  font-weight: 500;
  color: #303133;
  line-height: 1.5;
  margin-bottom: 4px;
  word-break: break-all;
}

.name-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 时间单元格样式 */
.time-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.time-cell > div:first-child {
  color: #303133;
  font-size: 13px;
}

.time-label {
  font-size: 12px;
  color: #909399;
  background: #f5f7fa;
  padding: 2px 8px;
  border-radius: 10px;
}

/* 操作按钮样式 */
.action-buttons {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
}

/* 表单样式 */
.knowledge-form {
  padding: 8px 0;
}

.form-info {
  background: #f5f7fa;
  padding: 16px;
  border-radius: 8px;
  margin-top: 24px;
}

.info-item {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 13px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-label {
  color: #909399;
  min-width: 60px;
}

.info-value {
  color: #303133;
  font-weight: 500;
}

/* 空状态样式 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.empty-icon {
  font-size: 60px;
  color: #c0c4cc;
  margin-bottom: 20px;
}

.empty-text {
  color: #909399;
  font-size: 14px;
  margin-bottom: 16px;
}

/* 加载动画 */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.el-table__row {
  animation: fadeIn 0.3s ease-out;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .knowledge-management {
    padding: 12px;
  }
  
  .header {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }
  
  .header-left, .header-right {
    width: 100%;
  }
  
  .search-inputs {
    flex-direction: column;
  }
  
  .search-inputs .el-input,
  .search-inputs .el-select,
  .search-inputs .el-button {
    width: 100%;
    margin-left: 0 !important;
  }
  
  .action-buttons {
    flex-wrap: wrap;
    justify-content: center;
  }
  
  .knowledge-name {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .knowledge-icon {
    width: 24px;
    height: 24px;
  }
}
</style>