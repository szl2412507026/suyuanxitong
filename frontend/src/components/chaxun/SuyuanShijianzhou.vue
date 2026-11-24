<template>
  <el-card shadow="never" class="suyuanshijianzhou">
    <template #header>
      <div class="mokuai-toubu">
        <span class="mokuai-biaoti">跨境全链路溯源时间轴</span>
        <el-tag
          v-if="chaxunJieguo"
          :type="chaxunJieguo.lianZhuangtai?.lianYouxiao ? 'success' : 'danger'"
          size="small"
        >
          {{ chaxunJieguo.lianZhuangtai?.laiyuanMingcheng || '区块链节点' }}
          · 共 {{ chaxunJieguo.lianZhuangtai?.zongQukuaiShu || 0 }} 块
        </el-tag>
      </div>
    </template>

    <div v-if="jiazaiZhong" class="jiazaizhanwei">
      <el-skeleton :rows="6" animated />
    </div>

    <el-alert
      v-else-if="chaxunCuowu"
      :title="chaxunCuowu"
      type="error"
      show-icon
      :closable="false"
    />

    <el-empty
      v-else-if="!chaxunJieguo"
      description="请在上方输入或点击快捷溯源码，查看跨境商品全链路溯源信息"
    />

    <div v-else class="jieguozhuti">
      <!-- 底层账本有效性校验横幅 -->
      <el-alert
        :title="lianHengfuWenben"
        :type="chaxunJieguo.lianZhuangtai?.lianYouxiao ? 'success' : 'error'"
        show-icon
        :closable="false"
        class="sy-jianju-xia"
      />

      <!-- 模拟扫码直达链接卡片 -->
      <div class="saomalianjiequ sy-jianju-xia">
        <div class="lianjie-zuo">
          <span class="lianjie-biaoqian">扫码溯源直达链接：</span>
          <span class="sy-dengkuan lianjie-dizhi">{{ saomaZhidaLianjie }}</span>
        </div>
        <div class="lianjie-caozuo">
          <el-button size="small" @click="fuzhiLianjie">复制链接</el-button>
          <el-button type="primary" plain size="small" @click="daoruHeyanSuyuanMa">
            带此码去验真
          </el-button>
        </div>
      </div>

      <!-- 商品基础档案与链上汇总统计 -->
      <el-descriptions :column="2" border size="small" class="sy-jianju-xia">
        <el-descriptions-item label="溯源码">
          <el-tag type="primary" effect="dark" size="small" class="sy-dengkuan">
            {{ chaxunJieguo.suyuanMa }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="商品名称">
          <strong>{{ chaxunJieguo.shangpinXinxi?.shangpinMingcheng || '-' }}</strong>
        </el-descriptions-item>
        <el-descriptions-item label="商品编码">
          {{ chaxunJieguo.shangpinXinxi?.shangpinBianma || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="原产地">
          {{ chaxunJieguo.shangpinXinxi?.yuanchandi || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="包装规格">
          {{ chaxunJieguo.shangpinXinxi?.guige || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="生产批次号">
          <span class="sy-dengkuan">{{ chaxunJieguo.shangpinXinxi?.piciHao || '-' }}</span>
        </el-descriptions-item>
      </el-descriptions>

      <div class="tongjilanzu sy-jianju-xia">
        <el-tag type="primary" effect="plain">
          流转记录：{{ chaxunJieguo.tongji?.zongJiluShu || 0 }} 条
        </el-tag>
        <el-tag type="success" effect="plain">
          Ed25519 验真通过：{{ chaxunJieguo.tongji?.yiQianmingShu || 0 }} 条
        </el-tag>
        <el-tag type="warning" effect="plain">
          含电子单证：{{ chaxunJieguo.tongji?.danzhengShu || 0 }} 份
        </el-tag>
      </div>

      <!-- 流转事件时间轴 -->
      <el-empty
        v-if="!chaxunJieguo.shijianzhou || chaxunJieguo.shijianzhou.length === 0"
        description="该商品已完成建档，暂未有流转环节上链记录"
      />

      <el-timeline v-else class="shijianzhoulie">
        <el-timeline-item
          v-for="xiang in chaxunJieguo.shijianzhou"
          :key="`${xiang.qukuaiSuoyin}-${xiang.shijianBianhao}`"
          placement="top"
          :timestamp="`${syGeshihuaShijian(xiang.shijianchuo)} · 区块 #${xiang.qukuaiSuoyin}`"
          :type="huoquJiedianLeixing(xiang)"
        >
          <el-card shadow="hover" class="jiedian-kapian">
            <div class="kapian-dingbu">
              <div class="huanjie-biaoti">
                <strong>{{ xiang.huanjieMingcheng }}</strong>
                <el-tag type="warning" size="small">
                  {{ xiang.jueseMingcheng || xiang.caozuoJuese }}
                </el-tag>
              </div>
              <el-tag
                v-if="xiang.youQianming && xiang.qianmingYouxiao === true"
                type="success"
                effect="dark"
                size="small"
              >
                Ed25519 签名验真通过
              </el-tag>
              <el-tag
                v-else-if="xiang.youQianming && xiang.qianmingYouxiao === false"
                type="danger"
                effect="dark"
                size="small"
              >
                签名验真异常
              </el-tag>
              <el-tag v-else type="info" effect="plain" size="small">
                历史无签名区块
              </el-tag>
            </div>

            <div class="jiedian-xiangqing">
              <div>
                <span class="xiangqing-biaoqian">操作地点：</span>
                <span>{{ xiang.didian || '-' }}</span>
              </div>
              <div v-if="xiang.beizhu">
                <span class="xiangqing-biaoqian">业务备注：</span>
                <span>{{ xiang.beizhu }}</span>
              </div>
              <div>
                <span class="xiangqing-biaoqian">区块哈希：</span>
                <span class="sy-dengkuan" :title="xiang.qukuaiHash">
                  {{ syDuanHaxi(xiang.qukuaiHash) }}
                </span>
              </div>
              <div v-if="xiang.youQianming && xiang.qianmingYouxiao === false" class="qianming-yichangtishi">
                异常原因：{{ xiang.qianmingShuoming }}
              </div>
            </div>

            <!-- 附带电子单证存证信息及原件下载测试入口 -->
            <div v-if="xiang.danzhengHash" class="danzheng-cunzhengkuai">
              <div class="danzheng-hangtou">
                <span>
                  <el-tag type="danger" effect="plain" size="small">单证存证</el-tag>
                  <strong class="danzheng-ming">{{ xiang.danzhengMingcheng || '已存证单证' }}</strong>
                </span>
                <el-link
                  v-if="chazhaoDanzhengBianhao(xiang.danzhengHash)"
                  type="primary"
                  :href="pinjieXiazaiDizhi(chazhaoDanzhengBianhao(xiang.danzhengHash))"
                  target="_blank"
                  underline="never"
                >
                  下载链下原件
                </el-link>
              </div>
              <div class="danzheng-zhiwen sy-dengkuan">
                SHA-256: {{ xiang.danzhengHash }}
              </div>
            </div>
          </el-card>
        </el-timeline-item>
      </el-timeline>
    </div>
  </el-card>
</template>

<script setup>
import { computed } from 'vue';
import { ElMessage } from 'element-plus';
import { pinjieXiazaiDizhi } from '../../api/danzhengApi.js';
import { syDuanHaxi, syGeshihuaShijian } from '../../gongju/syGeshihua.js';

const props = defineProps({
  chaxunJieguo: {
    type: Object,
    default: null,
  },
  chaxunCuowu: {
    type: String,
    default: '',
  },
  jiazaiZhong: {
    type: Boolean,
    default: false,
  },
  danzhengLiebiao: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(['daoru-heyan']);

const lianHengfuWenben = computed(() => {
  const zhuangtai = props.chaxunJieguo?.lianZhuangtai;
  if (!zhuangtai) {
    return '';
  }
  if (zhuangtai.lianYouxiao) {
    return `数据来自健康节点「${zhuangtai.laiyuanMingcheng}」，整链校验通过且哈希未被篡改`;
  }
  return `警告：节点「${zhuangtai.laiyuanMingcheng}」账本校验异常（${zhuangtai.jiaoyanYuanyin || '校验失败'}）`;
});

const saomaZhidaLianjie = computed(() => {
  if (!props.chaxunJieguo?.suyuanMa) {
    return '';
  }
  const jichuDizhi = typeof window !== 'undefined' ? window.location.origin : '';
  return `${jichuDizhi}/chaxun?suyuanMa=${encodeURIComponent(props.chaxunJieguo.suyuanMa)}`;
});

// 按签名验证结果决定时间轴节点颜色类型
function huoquJiedianLeixing(xiang) {
  if (xiang.youQianming && xiang.qianmingYouxiao === true) {
    return 'success';
  }
  if (xiang.youQianming && xiang.qianmingYouxiao === false) {
    return 'danger';
  }
  return 'info';
}

// 用链上单证哈希反查链下元数据，匹配到即提供原件下载按钮
function chazhaoDanzhengBianhao(danzhengHash) {
  if (!danzhengHash || !Array.isArray(props.danzhengLiebiao)) {
    return '';
  }
  const pipeiXiang = props.danzhengLiebiao.find((xiang) => xiang.danzhengHash === danzhengHash);
  return pipeiXiang?.danzhengBianhao || '';
}

// 复制模拟扫码链接
async function fuzhiLianjie() {
  if (!saomaZhidaLianjie.value) {
    return;
  }
  try {
    await navigator.clipboard.writeText(saomaZhidaLianjie.value);
    ElMessage.success('已复制扫码溯源直达链接');
  } catch (err) {
    ElMessage.info(`请手动复制链接：${saomaZhidaLianjie.value}`);
  }
}

function daoruHeyanSuyuanMa() {
  if (props.chaxunJieguo?.suyuanMa) {
    emit('daoru-heyan', props.chaxunJieguo.suyuanMa);
  }
}
</script>

<style scoped>
.suyuanshijianzhou {
  border-radius: 8px;
}

.mokuai-toubu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.mokuai-biaoti {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.jiazaizhanwei {
  padding: 12px 4px;
}

.saomalianjiequ {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 6px;
  background-color: #f4f7fb;
  border: 1px solid #e2e8f0;
}

.lianjie-zuo {
  font-size: 12px;
  color: #303133;
  flex: 1;
  min-width: 200px;
}

.lianjie-biaoqian {
  color: #606266;
}

.lianjie-dizhi {
  color: #409eff;
}

.lianjie-caozuo {
  display: flex;
  gap: 8px;
}

.tongjilanzu {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.shijianzhoulie {
  padding-left: 4px;
  margin-top: 8px;
}

.jiedian-kapian {
  border-radius: 6px;
}

.kapian-dingbu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.huanjie-biaoti {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #1f2d3d;
}

.jiedian-xiangqing {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 13px;
  color: #303133;
}

.xiangqing-biaoqian {
  color: #606266;
}

.qianming-yichangtishi {
  margin-top: 4px;
  color: #f56c6c;
  font-size: 12px;
}

.danzheng-cunzhengkuai {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 4px;
  background-color: #f8fafc;
  border: 1px solid #e4e7ed;
}

.danzheng-hangtou {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
}

.danzheng-ming {
  margin-left: 6px;
  color: #1f2d3d;
}

.danzheng-zhiwen {
  margin-top: 6px;
  font-size: 12px;
  color: #606266;
}
</style>
