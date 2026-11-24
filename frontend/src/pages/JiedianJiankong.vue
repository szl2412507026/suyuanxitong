<template>
  <div class="jiedianjiankong">
    <!-- 顶部标题与刷新操作 -->
    <div class="dingbucozuo">
      <div>
        <h2 class="sy-yemianbiaoti">联盟链与港口节点监控</h2>
        <p class="sy-fubiaoti">
          实时巡检供应商（3001）、保税物流（3002）、自贸港海关（3003）三个 P2P 节点状态与账本同步情况
        </p>
      </div>
      <el-button type="primary" :loading="jiazaiZhong" @click="jiazaiQuanwangShuju">
        刷新全网状态
      </el-button>
    </div>

    <!-- 全网一致性状态横幅 -->
    <el-alert
      v-if="cuowuTishi"
      :title="cuowuTishi"
      type="error"
      show-icon
      :closable="false"
      class="sy-jianju-shang sy-jianju-xia"
    />
    <el-alert
      v-else
      :title="zhuangtaiHengfuWenben"
      :type="quanwangYizhi ? 'success' : 'warning'"
      show-icon
      :closable="false"
      class="sy-jianju-shang sy-jianju-xia"
    />

    <!-- 3 个自贸港节点状态卡片 -->
    <JiedianKapianZu
      :jiedian-liebiao="jiedianLiebiao"
      :tongbu-zhong-juese="tongbuZhongJuese"
      @tongbu="chuliJiedianTongbu"
    />

    <!-- 区块链账本浏览器 -->
    <QukuaiLiulanqi
      :qukuai-liebiao="qukuaiLiebiao"
      :laiyuan-mingcheng="laiyuanMingcheng"
      :lian-youxiao="lianYouxiao"
      :jiazai-zhong="jiazaiZhong"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import JiedianKapianZu from '../components/jiankong/JiedianKapianZu.vue';
import QukuaiLiulanqi from '../components/jiankong/QukuaiLiulanqi.vue';
import {
  huoquJiedianZhuangtai,
  huoquQukuaiLiebiao,
  chufaJiedianTongbu,
} from '../api/jiedianApi.js';

const jiazaiZhong = ref(false);
const tongbuZhongJuese = ref('');
const cuowuTishi = ref('');

const quanwangYizhi = ref(false);
const jiedianLiebiao = ref([]);
const qukuaiLiebiao = ref([]);
const laiyuanMingcheng = ref('');
const lianYouxiao = ref(true);

const zhuangtaiHengfuWenben = computed(() => {
  if (jiedianLiebiao.value.length === 0) {
    return '正在获取自贸港联盟链节点状态...';
  }
  const zaixianShu = jiedianLiebiao.value.filter((xiang) => xiang.zaixian).length;
  if (quanwangYizhi.value && zaixianShu === 3) {
    return '全网 3 个港口节点全部在线，最新区块哈希完全一致且整链校验通过';
  }
  if (quanwangYizhi.value) {
    return `当前 ${zaixianShu} 个在线节点账本一致且校验通过（存在离线节点）`;
  }
  return '检测到节点离线或账本校验异常，请查看下方红色节点卡片并点击一键同步恢复';
});

// 并发加载节点巡检状态与健康区块链账本
async function jiazaiQuanwangShuju() {
  jiazaiZhong.value = true;
  cuowuTishi.value = '';

  try {
    const [zhuangtaiJieguo, qukuaiJieguo] = await Promise.allSettled([
      huoquJiedianZhuangtai(),
      huoquQukuaiLiebiao(),
    ]);

    if (zhuangtaiJieguo.status === 'fulfilled') {
      quanwangYizhi.value = Boolean(zhuangtaiJieguo.value.quanwangYizhi);
      jiedianLiebiao.value = zhuangtaiJieguo.value.jiedianLiebiao || [];
    } else {
      cuowuTishi.value = `巡检节点失败：${zhuangtaiJieguo.reason?.message || '请确认业务后端 4000 端口已启动'}`;
    }

    if (qukuaiJieguo.status === 'fulfilled') {
      qukuaiLiebiao.value = qukuaiJieguo.value.qukuaiLiebiao || [];
      laiyuanMingcheng.value = qukuaiJieguo.value.laiyuanMingcheng || qukuaiJieguo.value.laiyuanJiedian || '';
      lianYouxiao.value = Boolean(qukuaiJieguo.value.lianYouxiao);
    } else if (!cuowuTishi.value) {
      cuowuTishi.value = `读取区块账本失败：${qukuaiJieguo.reason?.message || '所有节点均离线'}`;
    }
  } finally {
    jiazaiZhong.value = false;
  }
}

// 点击节点卡片上的“一键同步恢复”
async function chuliJiedianTongbu(juese) {
  tongbuZhongJuese.value = juese;
  try {
    const jieguo = await chufaJiedianTongbu(juese);
    ElMessage.success(jieguo.xiaoxi || '已触发同步请求');

    // 等待底层 P2P TCP 同步完成后刷新页面状态
    await new Promise((resolve) => setTimeout(resolve, 450));
    await jiazaiQuanwangShuju();
  } catch (err) {
    ElMessage.error(err.message || '触发同步失败');
  } finally {
    tongbuZhongJuese.value = '';
  }
}

onMounted(() => {
  jiazaiQuanwangShuju();
});
</script>

<style scoped>
.dingbucozuo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
</style>
