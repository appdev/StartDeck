<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { CheckCircle2, RotateCcw, Save, Search, Trash2 } from "@lucide/vue";
import { useRequireLogin } from "@/composables/useRequireLogin";
import { useAuthStore } from "@/stores/auth";
import {
  clearBrowserTapdCredential,
  loadBrowserTapdCredential,
  saveBrowserTapdCredential,
} from "./tapdCredentialStorage";
import { resolveTapdWorkspace } from "./tapdDefectApi";
import {
  normalizeTapdDefectWidgetData,
  resolveTapdDisplayName,
  scopeLabel,
  tapdErrorMessage,
} from "./tapdDefectModel";
import {
  TAPD_ACTIONABLE_DEFECT_STATUS,
  TAPD_ACTIONABLE_DEFECT_STATUS_LABEL,
} from "./tapdDefectTypes";
import type {
  TapdBlockedBugSnapshot,
  TapdConfigSaveOptions,
  TapdConnectorCredentialPayload,
  TapdCredentialStorage,
  TapdCredentialType,
  TapdDefectWidgetData,
} from "./tapdDefectTypes";
import TapdLogo from "./TapdLogo.vue";
import AppButton from "@/components/base/AppButton.vue";
import AppInput from "@/components/base/AppInput.vue";
import AppSelect from "@/components/base/AppSelect.vue";
import AppSegmentedControl from "@/components/base/AppSegmentedControl.vue";
import AppModalShell from "@/components/base/AppModalShell.vue";
import ConfirmDialog from "@/components/base/ConfirmDialog.vue";

const props = defineProps<{
  data: TapdDefectWidgetData;
  widgetId: string;
}>();

const emit = defineEmits<{
  close: [];
  save: [data: TapdDefectWidgetData, options?: TapdConfigSaveOptions];
}>();

const limitOptions = [30, 50, 100, 200] as const;
const auth = useAuthStore();
const { requireLogin } = useRequireLogin();
const requireTapdMutation = () => requireLogin("请先登录后再配置 TAPD 组件。");
const hasInitialCredential = props.data.hasConnectorCredential === true;

const editor = reactive({
  credentialStorage: props.data.credentialStorage as TapdCredentialStorage,
  workspaceId: hasInitialCredential ? props.data.workspaceId : "",
  displayName: hasInitialCredential ? props.data.displayName || "" : "",
  projectName: hasInitialCredential ? props.data.projectName || "" : "",
  currentUser: hasInitialCredential ? props.data.query.currentUser || "" : "",
  visibilityScope: "owned-by-current-user" as const,
  limit: props.data.query.limit,
  order: props.data.query.order,
  fields: props.data.query.fields.join(","),
  severity: props.data.query.severity || "",
  priorityLabel: props.data.query.priorityLabel || "",
  iterationId: props.data.query.iterationId || "",
  label: props.data.query.label || "",
  module: props.data.query.module || "",
  versionReport: props.data.query.versionReport || "",
  source: props.data.query.source || "",
  bugtype: props.data.query.bugtype || "",
  refreshIntervalMinutes: props.data.refreshIntervalMinutes,
  credentialType: props.data.credentialType || ("basic" as TapdCredentialType),
  apiUser: "",
  apiPassword: "",
  accessToken: "",
});
const hasConnectorCredential = ref(props.data.hasConnectorCredential === true);
const credentialAccountHint = ref(props.data.credentialAccountHint || "");
const message = ref("");
const busy = ref(false);
const blockedSearch = ref("");
const showDeleteConfirm = ref(false);

const blockedRows = computed(() => {
  const keyword = blockedSearch.value.trim().toLowerCase();
  const snapshotsById = new Map(
    props.data.blockedBugSnapshots.map((item) => [item.id, item]),
  );
  return props.data.blockedBugIds
    .map(
      (id): TapdBlockedBugSnapshot =>
        snapshotsById.get(id) || {
          id,
          title: `缺陷 ${id}`,
        },
    )
    .filter((item) => {
      if (!keyword) return true;
      return (
        item.id.toLowerCase().includes(keyword) ||
        item.title.toLowerCase().includes(keyword)
      );
    });
});

const activeCredentialReady = computed(() => hasConnectorCredential.value);

const credentialStatusLabel = computed(() =>
  activeCredentialReady.value ? "已保存" : "未保存",
);

const previewTitle = computed(() => {
  if (!activeCredentialReady.value) return "TAPD 缺陷";
  return resolveTapdDisplayName(
    normalizeTapdDefectWidgetData({
      ...props.data,
      workspaceId: editor.workspaceId,
      projectName: editor.projectName,
      displayName: editor.displayName,
    }),
  );
});

const clearCredentialDependentEditor = () => {
  editor.workspaceId = "";
  editor.displayName = "";
  editor.projectName = "";
  editor.currentUser = "";
  editor.apiUser = "";
  editor.apiPassword = "";
  editor.accessToken = "";
};

const syncCredentialStatus = () => {
  const stored = loadBrowserTapdCredential(
    auth.username || "guest",
    props.widgetId,
  );
  hasConnectorCredential.value = Boolean(stored);
  credentialAccountHint.value =
    stored?.credentialType === "basic"
      ? stored.apiUser || ""
      : stored?.accessToken
        ? "****" + stored.accessToken.slice(-4)
        : "";
  if (stored) {
    editor.credentialType = stored.credentialType;
    editor.apiUser = stored.apiUser || "";
    editor.apiPassword = "";
    editor.accessToken = "";
    return;
  }
  if (!props.data.hasConnectorCredential) {
    clearCredentialDependentEditor();
  }
};

const hasCredentialDraft = () =>
  editor.credentialType === "basic"
    ? Boolean(editor.apiUser.trim() && editor.apiPassword.trim())
    : Boolean(editor.accessToken.trim());

const connectorCredentialFromDraft = ():
  | TapdConnectorCredentialPayload
  | undefined => {
  if (!hasCredentialDraft()) return undefined;
  if (editor.credentialType === "basic") {
    return {
      credentialType: "basic",
      apiUser: editor.apiUser.trim(),
      apiPassword: editor.apiPassword,
    };
  }
  return {
    credentialType: "bearer",
    accessToken: editor.accessToken.trim(),
  };
};

const loadConnectorCredential = () =>
  connectorCredentialFromDraft() ||
  loadBrowserTapdCredential(auth.username || "guest", props.widgetId) ||
  undefined;

const saveCredentialIfNeeded = async () => {
  if (editor.credentialStorage !== "browser") {
    hasConnectorCredential.value = false;
    credentialAccountHint.value = "";
    return Boolean(connectorCredentialFromDraft());
  }
  const draft = connectorCredentialFromDraft();
  if (draft) {
    saveBrowserTapdCredential(auth.username || "guest", props.widgetId, {
      ...draft,
      savedAt: new Date().toISOString(),
    });
    hasConnectorCredential.value = true;
    credentialAccountHint.value =
      draft.credentialType === "basic"
        ? draft.apiUser || ""
        : draft.accessToken
          ? "****" + draft.accessToken.slice(-4)
          : "";
    editor.apiPassword = "";
    editor.accessToken = "";
    return true;
  }
  return hasConnectorCredential.value;
};

const resolveWorkspaceName = async () => {
  if (!requireTapdMutation()) return;
  if (!editor.workspaceId.trim()) {
    message.value = "请先填写项目 ID";
    return;
  }
  busy.value = true;
  message.value = "正在读取项目名称";
  try {
    if (!activeCredentialReady.value) {
      const saved = await saveCredentialIfNeeded();
      if (!saved) {
        message.value = "请先保存 TAPD 浏览器插件凭据";
        return;
      }
      message.value = "凭据已保存，正在读取项目名称";
    }
    const response = await resolveTapdWorkspace(
      props.widgetId,
      editor.workspaceId.trim(),
      {
        credential: loadConnectorCredential(),
      },
    );
    if (response.status === "connected" && response.projectName) {
      editor.projectName = response.projectName;
      message.value = "项目名称已更新";
      return;
    }
    message.value = response.errorCode || "项目名称读取失败";
  } catch (error) {
    message.value =
      error instanceof Error
        ? tapdErrorMessage(error.message)
        : "项目名称读取失败";
  } finally {
    busy.value = false;
  }
};

const requestRemoveCredential = () => {
  if (!requireTapdMutation()) return;
  showDeleteConfirm.value = true;
  message.value = "";
};

const buildDisconnectedData = (): TapdDefectWidgetData => {
  const next = buildData();
  return normalizeTapdDefectWidgetData({
    ...next,
    workspaceId: "",
    projectName: "",
    displayName: undefined,
    hasServerCredential: false,
    hasConnectorCredential: false,
    credentialType: undefined,
    credentialAccountHint: undefined,
    query: {
      ...next.query,
      currentUser: undefined,
    },
    lastSummary: undefined,
  });
};

const removeCredential = async () => {
  busy.value = true;
  message.value = "";
  try {
    clearBrowserTapdCredential(auth.username || "guest", props.widgetId);
    hasConnectorCredential.value = false;
    credentialAccountHint.value = "";
    clearCredentialDependentEditor();
    showDeleteConfirm.value = false;
    emit("save", buildDisconnectedData());
  } catch (error) {
    message.value = error instanceof Error ? error.message : "删除失败";
    showDeleteConfirm.value = false;
  } finally {
    busy.value = false;
  }
};

const buildData = (): TapdDefectWidgetData =>
  normalizeTapdDefectWidgetData({
    ...props.data,
    requestMode: "connector",
    credentialStorage: editor.credentialStorage,
    workspaceId: editor.workspaceId,
    projectName: editor.projectName,
    displayName: editor.displayName,
    visibilityScope: "owned-by-current-user",
    refreshIntervalMinutes: editor.refreshIntervalMinutes,
    hasServerCredential: false,
    hasConnectorCredential:
      editor.credentialStorage === "browser"
        ? hasConnectorCredential.value
        : false,
    credentialType: activeCredentialReady.value
      ? editor.credentialType
      : undefined,
    credentialAccountHint: activeCredentialReady.value
      ? credentialAccountHint.value || undefined
      : undefined,
    query: {
      ...props.data.query,
      limit: editor.limit,
      order: editor.order,
      fields: editor.fields
        .split(",")
        .map((field) => field.trim())
        .filter(Boolean),
      currentUser: editor.currentUser,
      status: TAPD_ACTIONABLE_DEFECT_STATUS,
      vStatus: undefined,
      severity: editor.severity,
      priorityLabel: editor.priorityLabel,
      iterationId: editor.iterationId,
      label: editor.label,
      module: editor.module,
      versionReport: editor.versionReport,
      source: editor.source,
      bugtype: editor.bugtype,
    },
  });

const saveConfig = async () => {
  if (!requireTapdMutation()) return;
  busy.value = true;
  message.value = "";
  try {
    const saved = await saveCredentialIfNeeded();
    if (editor.credentialStorage === "browser" && !saved) {
      throw new Error("请先填写并保存 TAPD 浏览器插件凭据");
    }
    emit("save", buildData());
    message.value = "配置已保存";
  } catch (error) {
    message.value = error instanceof Error ? error.message : "保存失败";
  } finally {
    busy.value = false;
  }
};

const restoreBlocked = (id: string) => {
  if (!requireTapdMutation()) return;
  const next = buildData();
  next.blockedBugIds = next.blockedBugIds.filter((item) => item !== id);
  next.blockedBugSnapshots = next.blockedBugSnapshots.filter(
    (item) => item.id !== id,
  );
  if (next.lastSummary) {
    next.lastSummary = {
      ...next.lastSummary,
      blockedTotal: next.blockedBugIds.length,
    };
  }
  emit("save", normalizeTapdDefectWidgetData(next), { close: false });
  message.value = "已恢复屏蔽缺陷";
};

watch(
  () => props.data,
  () => {
    hasConnectorCredential.value = props.data.hasConnectorCredential === true;
    credentialAccountHint.value = props.data.credentialAccountHint || "";
  },
);

onMounted(() => {
  syncCredentialStatus();
});
</script>

<template>
  <AppModalShell
    show
    title="TAPD 缺陷参数"
    :subtitle="`${previewTitle} · ${scopeLabel(editor.visibilityScope)}`"
    appearance="baseline"
    size="workspace"
    :z-index="90"
    :close-on-overlay="!showDeleteConfirm && !busy"
    :close-on-escape="!showDeleteConfirm && !busy"
    :show-close="!busy"
    @close="emit('close')"
  >
    <template #headerLeading><TapdLogo /></template>
    <div class="tapd-config-body">
      <section class="tapd-config-section">
        <h4>连接</h4>
        <div class="tapd-form-grid">
          <label>
            <span>插件凭据</span>
            <strong :class="{ 'is-ready': activeCredentialReady }">
              {{ credentialStatusLabel }}
            </strong>
          </label>
          <label>
            <span>项目 ID</span>
            <AppInput v-model="editor.workspaceId" placeholder="workspace_id" />
          </label>
          <label>
            <span>展示名</span>
            <AppInput v-model="editor.displayName" placeholder="可选" />
          </label>
          <label>
            <span>项目名称</span>
            <AppInput v-model="editor.projectName" placeholder="从 TAPD 读取" />
          </label>
          <label>
            <span>当前账号</span>
            <AppInput v-model="editor.currentUser" placeholder="TAPD 用户名" />
          </label>
          <label>
            <span>处理范围</span>
            <strong>当前处理人</strong>
          </label>
        </div>
        <p class="tapd-hint">
          仅查询当前账号相关缺陷；Bearer Token 会优先尝试从 TAPD
          用户态接口自动识别账号，Basic Auth 可在这里填写 TAPD 用户名。
        </p>

        <div class="tapd-form-grid">
          <label>
            <span>凭证保存方式</span>
            <AppSegmentedControl
              :model-value="editor.credentialStorage"
              @update:model-value="
                editor.credentialStorage = $event as TapdCredentialStorage
              "
              :options="[
                { label: '本次', value: 'once' },
                { label: '浏览器', value: 'browser' },
              ]"
            />
          </label>
          <label>
            <span>网络出口</span>
            <strong>当前浏览器</strong>
          </label>
        </div>

        <div class="tapd-credential-grid">
          <label>
            <span>凭据类型</span>
            <AppSelect
              :model-value="editor.credentialType"
              @update:model-value="
                editor.credentialType = $event as TapdCredentialType
              "
            >
              <option value="basic">Basic Auth</option>
              <option value="bearer">Bearer Token</option>
            </AppSelect>
          </label>
          <label v-if="editor.credentialType === 'basic'">
            <span>API User</span>
            <AppInput v-model="editor.apiUser" autocomplete="off" />
          </label>
          <label v-if="editor.credentialType === 'basic'">
            <span>API Password</span>
            <AppInput
              v-model="editor.apiPassword"
              type="password"
              autocomplete="new-password"
            />
          </label>
          <label v-else>
            <span>Access Token</span>
            <AppInput
              v-model="editor.accessToken"
              type="password"
              autocomplete="new-password"
            />
          </label>
        </div>
        <p class="tapd-hint">
          浏览器插件模式由当前浏览器网络访问 TAPD，凭据只用于本地发起请求。
        </p>
        <div class="tapd-config-actions">
          <AppButton type="button" @click="resolveWorkspaceName">
            <CheckCircle2 :size="16" />
            读取项目名
          </AppButton>
          <AppButton
            type="button"
            variant="danger-soft"
            @click="requestRemoveCredential"
          >
            <Trash2 :size="16" />
            删除凭据
          </AppButton>
        </div>
        <p v-if="credentialAccountHint" class="tapd-hint">
          凭据账号：{{ credentialAccountHint }}
        </p>
      </section>

      <section class="tapd-config-section">
        <h4>查询参数</h4>
        <div class="tapd-form-grid">
          <label>
            <span>每页数量</span>
            <AppSelect v-model.number="editor.limit">
              <option v-for="limit in limitOptions" :key="limit" :value="limit">
                {{ limit }}
              </option>
            </AppSelect>
          </label>
          <label>
            <span>排序</span>
            <AppInput v-model="editor.order" />
          </label>
          <label class="wide">
            <span>字段</span>
            <AppInput v-model="editor.fields" />
          </label>
          <label>
            <span>刷新间隔（分钟）</span>
            <AppInput
              v-model.number="editor.refreshIntervalMinutes"
              type="number"
              min="1"
              max="1440"
            />
          </label>
        </div>
      </section>

      <section class="tapd-config-section">
        <h4>筛选参数</h4>
        <div class="tapd-form-grid">
          <label class="wide tapd-fixed-status">
            <span>展示状态</span>
            <strong>{{ TAPD_ACTIONABLE_DEFECT_STATUS_LABEL }}</strong>
            <small>
              固定只显示当前用户需要处理的缺陷；已解决、已验证、已关闭、延期不会展示。
            </small>
          </label>
          <label>
            <span>严重程度</span>
            <AppInput v-model="editor.severity" placeholder="severity" />
          </label>
          <label>
            <span>优先级</span>
            <AppInput
              v-model="editor.priorityLabel"
              placeholder="priority_label"
            />
          </label>
          <label>
            <span>迭代</span>
            <AppInput v-model="editor.iterationId" placeholder="iteration_id" />
          </label>
          <label>
            <span>重点关注标签</span>
            <AppInput v-model="editor.label" placeholder="label" />
          </label>
          <label>
            <span>模块</span>
            <AppInput v-model="editor.module" placeholder="module" />
          </label>
          <label>
            <span>版本</span>
            <AppInput
              v-model="editor.versionReport"
              placeholder="version_report"
            />
          </label>
          <label>
            <span>来源</span>
            <AppInput v-model="editor.source" placeholder="source" />
          </label>
          <label>
            <span>类型</span>
            <AppInput v-model="editor.bugtype" placeholder="bugtype" />
          </label>
        </div>
      </section>

      <section class="tapd-config-section">
        <h4>屏蔽列表</h4>
        <div class="tapd-blocked-tools">
          <span>{{ data.blockedBugIds.length }} 条</span>
          <label>
            <Search :size="15" />
            <AppInput v-model="blockedSearch" placeholder="搜索 ID 或标题" />
          </label>
        </div>
        <div class="tapd-blocked-list" data-testid="tapd-blocked-list">
          <p v-if="blockedRows.length === 0">暂无匹配结果</p>
          <div
            v-for="item in blockedRows"
            :key="item.id"
            class="tapd-blocked-row"
          >
            <strong>{{ item.id }}</strong>
            <span>{{ item.title }}</span>
            <AppButton type="button" @click="restoreBlocked(item.id)">
              <RotateCcw :size="15" />
              恢复
            </AppButton>
          </div>
        </div>
      </section>
    </div>

    <template #footer>
      <p class="tapd-config-message" role="status">{{ message }}</p>
      <AppButton variant="primary" :busy="busy" @click="saveConfig"
        ><Save :size="16" />保存配置</AppButton
      >
    </template>
  </AppModalShell>
  <ConfirmDialog
    v-model:show="showDeleteConfirm"
    title="确认删除 TAPD 凭据？"
    message="删除后会立即清空当前组件的 TAPD 连接信息并关闭配置页，组件会回到待配置状态。"
    confirm-label="确认删除"
    tone="danger"
    appearance="baseline"
    :z-index="100"
    :busy="busy"
    @confirm="removeCredential"
  />
</template>

<style scoped>
.tapd-config-body {
  display: grid;
  gap: 24px;
}
.tapd-config-section {
  display: grid;
  gap: 16px;
  min-width: 0;
}
.tapd-config-section + .tapd-config-section {
  border-top: 1px solid var(--sd-component-border);
  padding-top: 24px;
}
.tapd-config-section h4 {
  margin: 0;
  color: var(--sd-component-text-primary);
  font-size: 14px;
  font-weight: 600;
}
.tapd-form-grid,
.tapd-credential-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 24px;
}
.tapd-credential-grid {
  grid-template-columns: 160px repeat(2, minmax(0, 1fr));
}
.tapd-config-section label {
  display: grid;
  min-width: 0;
  gap: 6px;
  color: var(--sd-component-text-secondary);
  font-size: 12px;
  font-weight: 400;
}
label.wide {
  grid-column: 1 / -1;
}
.tapd-config-section strong {
  font-weight: 500;
}
strong.is-ready {
  color: var(--sd-state-success);
}
.tapd-hint,
.tapd-fixed-status small {
  margin: 0;
  color: var(--sd-component-text-secondary);
  font-size: 12px;
  line-height: 1.7;
}
.tapd-fixed-status {
  border-left: 2px solid var(--sd-component-border);
  padding-left: 12px;
}
.tapd-fixed-status strong {
  color: var(--sd-component-text-primary);
}
.tapd-config-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tapd-config-message {
  flex: 1;
  margin: 0;
  color: var(--sd-component-text-secondary);
  font-size: 12px;
  line-height: 1.6;
}
.tapd-blocked-tools {
  display: flex;
  align-items: center;
  gap: 16px;
}
.tapd-blocked-tools > span {
  color: var(--sd-component-text-secondary);
  font-size: 12px;
}
.tapd-blocked-tools label {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
}
.tapd-blocked-list {
  display: grid;
  max-height: 176px;
  min-height: 104px;
  gap: 8px;
  overflow: auto;
}
.tapd-blocked-list p {
  margin: 0;
  color: var(--sd-component-text-tertiary);
  font-size: 12px;
}
.tapd-blocked-row {
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr) auto;
  align-items: center;
  min-width: 0;
  gap: 12px;
  border-bottom: 1px solid var(--sd-component-border);
  padding: 8px 0;
}
.tapd-blocked-row strong,
.tapd-blocked-row span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tapd-blocked-row span {
  font-size: 13px;
  font-weight: 400;
}
@media (max-width: 767px) {
  .tapd-form-grid,
  .tapd-credential-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .tapd-blocked-row {
    grid-template-columns: 64px minmax(0, 1fr) auto;
    gap: 8px;
  }
}
</style>
