<script lang="ts">
  import { Upload, type UploadFile } from '@animal-island/svelte';

  interface Props {
    preset?: boolean;
    controlled?: boolean;
    listType?: 'text' | 'picture' | 'picture-card';
    drag?: boolean;
    disabled?: boolean;
    maxCount?: number;
    multiple?: boolean;
    accept?: string;
    progress?: boolean;
    noList?: boolean;
    tip?: string;
    rejectAll?: boolean;
    customRequest?: boolean;
    blockRemove?: boolean;
    ariaLabel?: string;
  }

  let {
    preset = false,
    controlled = false,
    listType = 'text',
    drag = false,
    disabled = false,
    maxCount,
    multiple = false,
    accept,
    progress = false,
    noList = false,
    tip,
    rejectAll = false,
    customRequest = false,
    blockRemove = false,
    ariaLabel = '上传附件',
  }: Props = $props();

  const FILES: UploadFile[] = [
    { uid: 'f1', name: 'island.png', size: 2048, type: 'image/png', status: 'done', percent: 100 },
    { uid: 'f2', name: 'notes.txt', size: 512, type: 'text/plain', status: 'uploading', percent: 40 },
    { uid: 'f3', name: 'broken.jpg', size: 1024, type: 'image/jpeg', status: 'error', percent: 100 },
  ];

  let files = $state<UploadFile[]>([...FILES]);
</script>

<div style="padding:40px;max-width:560px">
  <Upload
    fileList={controlled ? files : undefined}
    defaultFileList={preset ? FILES : []}
    {listType}
    {drag}
    {disabled}
    {maxCount}
    {multiple}
    {accept}
    progress={progress ? { type: 'bar' } : false}
    showUploadList={!noList}
    {tip}
    beforeUpload={rejectAll ? () => false : undefined}
    customRequest={customRequest
      ? ({ onProgress, onSuccess }) => {
          onProgress(50);
          onSuccess({ ok: true });
        }
      : undefined}
    {ariaLabel}
    onChange={(info) => {
      files = info.fileList;
      (window as unknown as { __uploadChange?: unknown }).__uploadChange = {
        status: info.file.status,
        count: info.fileList.length,
      };
    }}
    onRemove={(file) => {
      (window as unknown as { __uploadRemove?: string }).__uploadRemove = file.uid;
      return !blockRemove;
    }}
    onPreview={(file) => {
      (window as unknown as { __uploadPreview?: string }).__uploadPreview = file.uid;
    }}
    onExceed={(dropped) => {
      (window as unknown as { __uploadExceed?: number }).__uploadExceed = dropped.length;
    }}
  />
</div>
