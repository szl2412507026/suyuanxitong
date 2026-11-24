<template>
  <el-row :gutter="16" class="jiediankapianzu">
    <el-col
      v-for="jiedian in jiedianLiebiao"
      :key="jiedian.juese"
      :xs="24"
      :md="8"
      class="kapianlie"
    >
      <el-card
        shadow="hover"
        :class="['jiediankapian', { 'kapian-yichang': jiedian.zaixian && !jiedian.valid, 'kapian-lixian': !jiedian.zaixian }]"
      >
        <template #header>
          <div class="kapian-toubu">
            <div>
              <div class="jiedianming">{{ jiedian.mingcheng }}</div>
              <div class="jiediandaima">{{ jiedian.juese }}</div>
            </div>
            <el-tag :type="jiedian.zaixian ? 'success' : 'info'" effect="dark">
              {{ jiedian.zaixian ? '在线' : '离线' }}
            </el-tag>
          </div>
        </template>

        <div class="jiedian-xiangqing">
          <div class="shuxinghang">
            <span class="biaoqian">节点端口</span>
            <span class="neirong">
              API {{ jiedian.apiPort || '-' }} / P2P {{ jiedian.p2pPort || '-' }}
            </span>
          </div>

          <div class="shuxinghang">
            <span class="biaoqian">当前块高</span>
            <span class="neirong kuaigaoshu">
              {{ jiedian.zaixian ? `${jiedian.blockCount} 块` : '-' }}
            </span>
          </div>

          <div class="shuxinghang">
            <span class="biaoqian">P2P 邻居数</span>
            <span class="neirong">
              {{ jiedian.zaixian ? `${jiedian.peerCount} 个` : '-' }}
            </span>
          </div>

          <div class="shuxinghang">
            <span class="biaoqian">最新哈希</span>
            <span class="neirong sy-dengkuan" :title="jiedian.latestHash || ''">
              {{ jiedian.zaixian ? duanHaxi(jiedian.latestHash) : '-' }}
            </span>
          </div>

          <div class="shuxinghang">
            <span class="biaoqian">账本校验</span>
            <span class="neirong">
              <el-tag v-if="jiedian.zaixian && jiedian.valid" type="success" size="small">
                完整未被篡改
              </el-tag>
              <el-tag v-else-if="jiedian.zaixian && !jiedian.valid" type="danger" size="small">
                异常（区块 #{{ jiedian.invalidIndex }}）
              </el-tag>
              <el-tag v-else type="info" size="small">
                无法校验（节点离线）
              </el-tag>
            </span>
          </div>

          <!-- 发现异常或离线时展示详细原因 -->
          <div v-if="!jiedian.zaixian || !jiedian.valid" class="yichangtishi">
            {{ jiedian.jiaoyanYuanyin || jiedian.cuowu || '节点状态异常' }}
          </div>
        </div>

        <div class="kapian-dibu">
          <el-button
            :type="jiedian.zaixian && !jiedian.valid ? 'warning' : 'primary'"
            :plain="jiedian.valid"
            size="small"
            :disabled="!jiedian.zaixian"
            :loading="tongbuZhongJuese === jiedian.juese"
            @click="dianjiTongbu(jiedian.juese)"
          >
            {{ jiedian.zaixian && !jiedian.valid ? '一键同步恢复 (/sync)' : '手动触发同步 (/sync)' }}
          </el-button>
        </div>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup>
defineProps({
  jiedianLiebiao: {
    type: Array,
    default: () => [],
  },
  tongbuZhongJuese: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['tongbu']);

// 缩略展示长哈希，保留前 10 位和后 8 位
function duanHaxi(haxi) {
  if (!haxi) {
    return '-';
  }
  if (haxi.length <= 22) {
    return haxi;
  }
  return `${haxi.slice(0, 10)}...${haxi.slice(-8)}`;
}

// 通知父页面触发指定角色节点同步
function dianjiTongbu(juese) {
  emit('tongbu', juese);
}
</script>

<style scoped>
.kapianlie {
  margin-bottom: 16px;
}

.jiediankapian {
  height: 100%;
  border-radius: 8px;
}

.kapian-yichang {
  border: 1px solid #f56c6c;
  background-color: #fff6f6;
}

.kapian-lixian {
  opacity: 0.88;
}

.kapian-toubu {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.jiedianming {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.jiediandaima {
  margin-top: 2px;
  font-size: 12px;
  color: #909399;
}

.jiedian-xiangqing {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 13px;
}

.shuxinghang {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.biaoqian {
  color: #606266;
  flex-shrink: 0;
}

.neirong {
  color: #303133;
  text-align: right;
}

.kuaigaoshu {
  font-weight: 600;
  color: #409eff;
}

.yichangtishi {
  padding: 8px 10px;
  border-radius: 4px;
  background-color: #fef0f0;
  color: #f56c6c;
  font-size: 12px;
  line-height: 1.5;
}

.kapian-dibu {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #ebeef5;
  display: flex;
  justify-content: flex-end;
}
</style>
