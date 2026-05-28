/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  // додайте інші змінні тут
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
