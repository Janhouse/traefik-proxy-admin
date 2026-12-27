<script setup lang="ts">
import { onBeforeUnmount, watch } from "vue";

const props = defineProps<{ open: boolean; label: string }>();
const emit = defineEmits<{ close: [] }>();

function onKeydown(e: KeyboardEvent) {
  if (e.key === "Escape") emit("close");
}

watch(
  () => props.open,
  (isOpen) => {
    if (typeof document === "undefined") return;
    if (isOpen) {
      document.addEventListener("keydown", onKeydown);
      document.body.style.overflow = "hidden";
    } else {
      document.removeEventListener("keydown", onKeydown);
      document.body.style.overflow = "";
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (typeof document === "undefined") return;
  document.removeEventListener("keydown", onKeydown);
  document.body.style.overflow = "";
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="tpa-lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="label"
      @click.self="emit('close')"
    >
      <button
        type="button"
        class="tpa-lightbox-close"
        aria-label="Close"
        @click="emit('close')"
      >
        ×
      </button>
      <div class="tpa-lightbox-body" @click.self="emit('close')">
        <slot />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.tpa-lightbox-backdrop {
  position: fixed;
  inset: 0;
  z-index: 999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(7, 11, 18, 0.88);
  backdrop-filter: blur(4px);
  overflow: auto;
}

.tpa-lightbox-close {
  position: fixed;
  top: 16px;
  right: 20px;
  z-index: 1000;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(15, 23, 34, 0.85);
  color: #f8fafc;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.tpa-lightbox-close:hover {
  background: rgba(30, 41, 59, 0.95);
}

.tpa-lightbox-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 96vw;
  max-height: 94vh;
}
</style>
