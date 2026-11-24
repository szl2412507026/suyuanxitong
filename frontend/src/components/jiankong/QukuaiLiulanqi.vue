<template>
  <el-card shadow="never" class="qukuailiulanqi">
    <template #header>
      <div class="liulanqi-toubu">
        <div class="toubu-zuo">
          <span class="qukuai-biaoti">区块链账本浏览器</span>
          <el-tag v-if="laiyuanMingcheng" type="info" size="small">
            数据源：{{ laiyuanMingcheng }}
          </el-tag>
          <el-tag v-if="laiyuanMingcheng" :type="lianYouxiao ? 'success' : 'danger'" size="small">
            {{ lianYouxiao ? '整链有效' : '账本异常' }}
          </el-tag>
          <span class="kuaishutishi">共 {{ qukuaiLiebiao.length }} 个区块</span>
        </div>

        <div class="toubu-you">
          <el-switch
            v-model="daoxuXianshi"
            active-text="最新区块在前"
            inactive-text="按高度正序"
          />
        </div>
      </div>
    </template>

    <el-table
      v-loading="jiazaiZhong"
      :data="xianshiQukuaiLiebiao"
      border
      stripe
      row-key="index"
      empty-text="暂无区块数据，请先确认区块链节点与业务后端已启动"
    >
      <!-- 展开行：查看完整载荷 JSON 与全长哈希 -->
      <el-table-column type="expand">
        <template #default="{ row }">
          <div class="zhankaiqu">
            <div class="haxiduibi">
              <div>
                <strong>本块哈希 (hash)：</strong>
                <span class="sy-dengkuan">{{ row.hash }}</span>
              </div>
              <div>
                <strong>前块哈希 (previousHash)：</strong>
                <span class="sy-dengkuan">{{ row.previousHash }}</span>
              </div>
            </div>
            <div class="zaihebiaoti">区块载荷原始数据 (data)：</div>
            <pre class="zaihejson sy-dengkuan">{{ geshihuaJson(row.data) }}</pre>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="区块高度" width="110" align="center">
        <template #default="{ row }">
          <el-tag :type="row.index === 0 ? 'info' : 'primary'" effect="plain">
            #{{ row.index }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="业务摘要与安全标识" min-width="260">
        <template #default="{ row }">
          <div v-if="row.index === 0 || typeof row.data !== 'object' || !row.data">
            <el-tag type="info" size="small">创世区块 / 文本记录</el-tag>
            <span class="wenbenzhaiyao">{{ row.data }}</span>
          </div>
          <div v-else class="yewuzhaiyao">
            <el-tag v-if="row.data.suyuanMa" type="primary" size="small">
              {{ row.data.suyuanMa }}
            </el-tag>
            <el-tag v-if="row.data.huanjieMingcheng || row.data.huanjie" type="success" size="small">
              {{ row.data.huanjieMingcheng || row.data.huanjie }}
            </el-tag>
            <el-tag v-if="row.data.caozuoJuese" type="warning" size="small">
              {{ row.data.caozuoJuese }}
            </el-tag>
            <el-tag v-if="row.data.qianming" type="success" effect="dark" size="small">
              Ed25519已签名
            </el-tag>
            <el-tag v-else type="info" effect="plain" size="small">
              历史无签名
            </el-tag>
            <el-tag v-if="row.data.danzhengHash" type="danger" effect="plain" size="small">
              含单证指纹
            </el-tag>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="PoW Nonce" width="110" align="center">
        <template #default="{ row }">
          <span class="sy-dengkuan">{{ row.nonce }}</span>
        </template>
      </el-table-column>

      <el-table-column label="出块时间" width="175">
        <template #default="{ row }">
          {{ geshihuaShijian(row.timestamp) }}
        </template>
      </el-table-column>

      <el-table-column label="区块哈希 (缩略)" min-width="200">
        <template #default="{ row }">
          <span class="sy-dengkuan" :title="row.hash">
            {{ duanHaxi(row.hash) }}
          </span>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
  qukuaiLiebiao: {
    type: Array,
    default: () => [],
  },
  laiyuanMingcheng: {
    type: String,
    default: '',
  },
  lianYouxiao: {
    type: Boolean,
    default: true,
  },
  jiazaiZhong: {
    type: Boolean,
    default: false,
  },
});

const daoxuXianshi = ref(true);

// 按开关决定展示顺序（不修改原数组）
const xianshiQukuaiLiebiao = computed(() => {
  const fuben = [...props.qukuaiLiebiao];
  return daoxuXianshi.value ? fuben.reverse() : fuben;
});

function duanHaxi(haxi) {
  if (!haxi) {
    return '-';
  }
  if (haxi.length <= 24) {
    return haxi;
  }
  return `${haxi.slice(0, 12)}...${haxi.slice(-8)}`;
}

function geshihuaShijian(shijianchuo) {
  if (!shijianchuo) {
    return '-';
  }
  return new Date(shijianchuo).toLocaleString('zh-CN', { hour12: false });
}

function geshihuaJson(shuju) {
  if (typeof shuju === 'string') {
    return shuju;
  }
  return JSON.stringify(shuju, null, 2);
}
</script>

<style scoped>
.qukuailiulanqi {
  border-radius: 8px;
}

.liulanqi-toubu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.toubu-zuo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.qukuai-biaoti {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.kuaishutishi {
  font-size: 13px;
  color: #909399;
}

.yewuzhaiyao {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.wenbenzhaiyao {
  margin-left: 8px;
  color: #606266;
}

.zhankaiqu {
  padding: 12px 20px;
  background-color: #fafafa;
}

.haxiduibi {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
  color: #303133;
  margin-bottom: 10px;
}

.zaihebiaoti {
  font-size: 12px;
  font-weight: 600;
  color: #606266;
  margin-bottom: 6px;
}

.zaihejson {
  margin: 0;
  padding: 10px 12px;
  border-radius: 4px;
  background-color: #1e293b;
  color: #e2e8f0;
  font-size: 12px;
  line-height: 1.5;
  overflow-x: auto;
}
</style>
