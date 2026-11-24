<template>
  <el-card shadow="never" class="danzhengshangchuan">
    <template #header>
      <div class="mokuai-toubu">
        <div class="toubu-zuo">
          <span class="mokuai-biaoti">2. 电子单证存证上传（可选）</span>
          <el-tag type="info" size="small">链下存原件 + SHA-256 指纹上链</el-tag>
        </div>
        <el-button link type="primary" size="small" @click="dakaiLishiChouti">
          从已存证单证选取
        </el-button>
      </div>
    </template>

    <!-- 上传区与当前已绑定单证指纹展示 -->
    <div class="shangchuan-zhuti">
      <el-upload
        ref="shangchuanZujian"
        action="#"
        :auto-upload="true"
        :show-file-list="false"
        :before-upload="jiaoyanWenjian"
        :http-request="zhixingShangchuan"
        class="shangchuan-anniuqu"
      >
        <el-button type="primary" plain :loading="shangchuanZhong">
          选择单证原件并计算 SHA-256 指纹
        </el-button>
        <template #tip>
          <div class="el-upload__tip">
            支持原产地证、报关单、检疫证明等任意文件（10MB 以内），上传后原件保存在链下 uploads/
          </div>
        </template>
      </el-upload>

      <!-- 上传回执与绑定状态 -->
      <div v-if="bangdingDanzheng" class="danzheng-huizhi">
        <div class="huizhi-dingbu">
          <div class="wenjian-mingcheng">
            <el-tag type="success" size="small">已绑定待上链</el-tag>
            <strong>{{ bangdingDanzheng.danzhengMingcheng }}</strong>
            <span class="wenjian-daxiao">
              ({{ syGeshihuaWenjianDaxiao(bangdingDanzheng.wenjianDaxiao) }})
            </span>
          </div>
          <div class="huizhi-caozuo">
            <el-link
              v-if="bangdingDanzheng.danzhengBianhao"
              type="primary"
              :href="pinjieXiazaiDizhi(bangdingDanzheng.danzhengBianhao)"
              target="_blank"
              underline="never"
            >
              下载原件测试
            </el-link>
            <el-button link type="danger" size="small" @click="qingchuDanzheng">
              清除绑定
            </el-button>
          </div>
        </div>

        <div class="zhiwen-hang">
          <span class="zhiwen-biaoqian">SHA-256 存证指纹：</span>
          <span class="zhiwen-zhi sy-dengkuan">{{ bangdingDanzheng.danzhengHash }}</span>
        </div>
      </div>
    </div>

    <!-- 已存证历史单证弹窗，方便课堂快速复用历史原件 -->
    <el-dialog
      v-model="lishiTanchuangXianshi"
      title="链下已存证单证清单"
      width="680px"
    >
      <el-table
        v-loading="liebiaoJiazaiZhong"
        :data="lishiDanzhengLiebiao"
        border
        size="small"
        max-height="320"
        empty-text="暂无已存证单证记录"
      >
        <el-table-column prop="danzhengMingcheng" label="单证原件名称" min-width="150" />
        <el-table-column label="SHA-256 指纹 (缩略)" min-width="180">
          <template #default="{ row }">
            <span class="sy-dengkuan" :title="row.danzhengHash">
              {{ syDuanHaxi(row.danzhengHash) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="大小" width="84" align="right">
          <template #default="{ row }">
            {{ syGeshihuaWenjianDaxiao(row.wenjianDaxiao) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="130" align="center">
          <template #default="{ row }">
            <el-link
              type="primary"
              :href="pinjieXiazaiDizhi(row.danzhengBianhao)"
              target="_blank"
              underline="never"
            >
              下载
            </el-link>
            <el-button
              link
              type="success"
              size="small"
              class="xuanze-anniu"
              @click="xuanzeLishiDanzheng(row)"
            >
              选用此单证
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import {
  shangchuanDanzhengWenjian,
  huoquDanzhengLiebiao,
  pinjieXiazaiDizhi,
} from '../../api/danzhengApi.js';
import {
  syDuanHaxi,
  syGeshihuaWenjianDaxiao,
} from '../../gongju/syGeshihua.js';

defineProps({
  bangdingDanzheng: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['shangchuan-chenggong', 'qingchu-danzheng']);

const shangchuanZujian = ref(null);
const shangchuanZhong = ref(false);
const lishiTanchuangXianshi = ref(false);
const liebiaoJiazaiZhong = ref(false);
const lishiDanzhengLiebiao = ref([]);

// 校验待上传单证大小与非空性（与后端 10MB 限制保持一致）
function jiaoyanWenjian(wenjian) {
  if (!wenjian || wenjian.size === 0) {
    ElMessage.warning('请选择非空的单证文件');
    return false;
  }
  const zuidaxianzhi = 10 * 1024 * 1024;
  if (wenjian.size > zuidaxianzhi) {
    ElMessage.warning('单证文件大小不能超过 10MB');
    return false;
  }
  return true;
}

// 自定义上传逻辑：提交给 Express /api/danzheng/shangchuan
async function zhixingShangchuan(qingqiuDuixiang) {
  shangchuanZhong.value = true;
  try {
    const jieguo = await shangchuanDanzhengWenjian(qingqiuDuixiang.file);
    ElMessage.success(jieguo.xiaoxi || '单证指纹提取成功');
    emit('shangchuan-chenggong', jieguo.shuju);
  } catch (err) {
    ElMessage.error(err.message || '单证上传失败');
  } finally {
    shangchuanZhong.value = false;
    shangchuanZujian.value?.clearFiles();
  }
}

// 打开已存证单证清单弹窗
async function dakaiLishiChouti() {
  lishiTanchuangXianshi.value = true;
  liebiaoJiazaiZhong.value = true;
  try {
    const jieguo = await huoquDanzhengLiebiao();
    const shuju = jieguo.shuju || [];
    lishiDanzhengLiebiao.value = [...shuju].reverse();
  } catch (err) {
    ElMessage.error(err.message || '获取单证清单失败');
  } finally {
    liebiaoJiazaiZhong.value = false;
  }
}

function xuanzeLishiDanzheng(danzheng) {
  console.log('+-+-++-+--+-', '选用已存证单证:', danzheng.danzhengMingcheng);
  emit('shangchuan-chenggong', danzheng);
  lishiTanchuangXianshi.value = false;
}

function qingchuDanzheng() {
  emit('qingchu-danzheng');
}
</script>

<style scoped>
.danzhengshangchuan {
  border-radius: 8px;
}

.mokuai-toubu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.toubu-zuo {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mokuai-biaoti {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.shangchuan-zhuti {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.danzheng-huizhi {
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #d9ecff;
  background-color: #f4f9ff;
}

.huizhi-dingbu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.wenjian-mingcheng {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #1f2d3d;
}

.wenjian-daxiao {
  font-size: 12px;
  color: #909399;
}

.huizhi-caozuo {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
}

.zhiwen-hang {
  margin-top: 8px;
  font-size: 12px;
  color: #303133;
  line-height: 1.5;
}

.zhiwen-biaoqian {
  color: #606266;
}

.xuanze-anniu {
  margin-left: 8px;
}
</style>
