<template>
  <div class="parameter-settings">
    <div class="header">
      <h3>参数规则设置</h3>
      <el-button type="primary" size="small" @click="addParameter">
        <i class="el-icon-plus"></i> 添加参数
      </el-button>
    </div>
    
    <div v-if="parameters.length === 0" class="empty-tip">
      <el-empty description="暂无参数规则" :image-size="80">
        <p>请添加参数并设置范围</p>
      </el-empty>
    </div>
    
    <el-table 
      v-else
      :data="parameters" 
      border 
      style="width: 100%"
      class="parameter-table"
    >
      <el-table-column label="参数名" width="150">
        <template slot-scope="{ row }">
          <el-input 
            v-model="row.name" 
            placeholder="如: m, v" 
            size="small"
            @change="emitUpdate"
          />
        </template>
      </el-table-column>
      
      <el-table-column label="最小值" width="150">
        <template slot-scope="{ row }">
          <el-input-number 
            v-model="row.min" 
            :step="0.1" 
            size="small"
            controls-position="right"
            @change="emitUpdate"
          />
        </template>
      </el-table-column>
      
      <el-table-column label="最大值" width="150">
        <template slot-scope="{ row }">
          <el-input-number 
            v-model="row.max" 
            :step="0.1" 
            size="small"
            controls-position="right"
            @change="emitUpdate"
          />
        </template>
      </el-table-column>
      
      <el-table-column label="步长" width="150">
        <template slot-scope="{ row }">
          <el-input-number 
            v-model="row.step" 
            :step="0.1" 
            :min="0.1" 
            size="small"
            controls-position="right"
            @change="emitUpdate"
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
      <p>1. 在题目内容中使用 <code>{{参数名}}</code> 格式插入参数占位符</p>
      <p>2. 例如：质量为 <code>{{m}}</code> kg 的物体</p>
      <p>3. 在正确答案计算公式中直接使用参数名进行计算</p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ParameterSettings',
  props: {
    value: Array
  },
  data() {
    return {
      parameters: this.value || []
    };
  },
  methods: {
    // 添加参数
    addParameter() {
      this.parameters.push({
        name: '',
        min: 0,
        max: 10,
        step: 1
      });
      this.emitUpdate();
    },
    
    // 移除参数
    removeParameter(index) {
      this.parameters.splice(index, 1);
      this.emitUpdate();
    },
    
    // 触发更新
    emitUpdate() {
      this.$emit('input', this.parameters);
      this.$emit('update');
    }
  },
  watch: {
    value(newVal) {
      if (newVal !== this.parameters) {
        this.parameters = newVal || [];
      }
    },
    parameters: {
      handler() {
        this.emitUpdate();
      },
      deep: true
    }
  }
};
</script>

<style scoped>
.parameter-settings {
  margin-top: 25px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.header h3 {
  margin: 0;
  font-size: 16px;
  color: #303133;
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
</style>