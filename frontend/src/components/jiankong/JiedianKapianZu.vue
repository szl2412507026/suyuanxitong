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
        :class="[
          'jiediankapian',
          'sy-kapian',
          { 'kapian-yichang': jiedian.zaixian && !jiedian.valid, 'kapian-lixian': !jiedian.zaixian },
        ]"
      >
        <template #header>
          <div class="kapian-toubu">
            <div>
              <div class="jiedianming">{{ jiedian.mingcheng }}</div>
              <div class="jiedianduankou sy-shuzidenkuan">
                API {{ jiedian.apiPort || '-' }} · P2P {{ jiedian.p2pPort || '-' }}
              </div>
            </div>
            <el-tag :type="huoquZhuangtaiTagLeixing(jiedian)" effect="dark" size="small">
              {{ huoquZhuangtaiWenben(jiedian) }}
            </el-tag>
          </div>
        </template>

        <!-- 核心数字指标双格 -->
        <div class="zhibiaowangge">
          <div class="zhibiaoxiang">
            <span class="zhibiao-biaoqian">当前块高</span>
            <span class="zhibiao-shuzi kuaigaoshu sy-shuzidenkuan">
              {{ jiedian.zaixian ? jiedian.blockCount : '-' }}
            </span>
          </div>
          <div class="zhibiaoxiang">
            <span class="zhibiao-biaoqian">P2P 邻居</span>
            <span class="zhibiao-shuzi sy-shuzidenkuan">
              {{ jiedian.zaixian ? jiedian.peerCount : '-' }}
            </span>
          </div>
        </div>

        <div class="haxihang">
          <span class="biaoqian">最新哈希</span>
          <span class="neirong sy-dengkuan" :title="jiedian.latestHash || ''">
            {{ jiedian.zaixian ? syDuanHaxi(jiedian.latestHash, 10, 8) : '-' }}
          </span>
        </div>

        <!-- 异常或离线时展示必需错误原因 -->
        <div v-if="!jiedian.zaixian || !jiedian.valid" class="yichangtishi" role="alert">
          {{ jiedian.jiaoyanYuanyin || jiedian.cuowu || '节点状态异常' }}
        </div>

        <div class="kapian-dibu">
          <span class="jiaoyanwenzi" :class="{ 'wenzi-zhengchang': jiedian.zaixian && jiedian.valid, 'wenzi-yichang': jiedian.zaixian && !jiedian.valid }">
            {{ jiedian.zaixian ? (jiedian.valid ? '账本完整性已校验' : `区块 #${jiedian.invalidIndex} 校验异常`) : '无法校验' }}
          </span>
          <el-button
            :type="jiedian.zaixian && !jiedian.valid ? 'warning' : 'primary'"
            :plain="jiedian.valid"
            size="small"
            :disabled="!jiedian.zaixian"
            :loading="tongbuZhongJuese === jiedian.juese"
            @click="dianjiTongbu(jiedian.juese)"
          >
            {{ jiedian.zaixian && !jiedian.valid ? '一键同步恢复' : '手动同步' }}
          </el-button>
        </div>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup>
import { syDuanHaxi } from '../../gongju/syGeshihua.js';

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

function huoquZhuangtaiTagLeixing(jiedian) {
  if (!jiedian.zaixian) {
    return 'info';
  }
  return jiedian.valid ? 'success' : 'danger';
}

function huoquZhuangtaiWenben(jiedian) {
  if (!jiedian.zaixian) {
    return '离线';
  }
  return jiedian.valid ? '在线' : `区块 #${jiedian.invalidIndex} 异常`;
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
}

.kapian-yichang {
  border: 1px solid #f56c6c;
  background-color: #fff6f6;
}

.kapian-lixian {
  opacity: 0.85;
}

.kapian-toubu {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.jiedianming {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.jiedianduankou {
  margin-top: 3px;
  font-size: 12px;
  color: #909399;
}

.zhibiaowangge {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-bottom: 12px;
}

.zhibiaoxiang {
  display: flex;
  flex-direction: column;
  padding: 8px 10px;
  border-radius: 6px;
  background-color: #f8fafc;
}

.zhibiao-biaoqian {
  font-size: 12px;
  color: #606266;
}

.zhibiao-shuzi {
  margin-top: 2px;
  font-size: 20px;
  font-weight: 700;
  color: #1f2d3d;
}

.kuaigaoshu {
  color: #409eff;
}

.haxihang {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.biaoqian {
  color: #606266;
  flex-shrink: 0;
}

.neirong {
  color: #303133;
  text-align: right;
  font-size: 12px;
}

.yichangtishi {
  margin-top: 10px;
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
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.jiaoyanwenzi {
  font-size: 12px;
  color: #909399;
}

.wenzi-zhengchang {
  color: #529b2e;
}

.wenzi-yichang {
  color: #f56c6c;
  font-weight: 600;
}
</style>
