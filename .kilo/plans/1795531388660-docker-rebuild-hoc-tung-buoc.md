# Docker rebuild — lộ trình học 7 bước (nhánh `docker-rebuild`)

Mục tiêu: build lại từ số 0, mỗi bước phải **chạy được** trước khi thêm bước mới. User tự gõ
`Dockerfile` / `docker-compose.yml`; agent chỉ giải thích, review, kiểm chứng.

## Sự thật môi trường (đã đo)

- Docker 29.10.0, Compose v5.8.0, daemon chạy, 0 container.
- App: NestJS 12, ESM (`"type": "module"`), Prisma 7 + `@prisma/adapter-pg`, port 3000, Swagger `/API`.
- `tsconfig.json`: `module/moduleResolution: nodenext`, `outDir: ./dist`, `rootDir: "."` → entry là `dist/src/main.js`,
  **không phải** `dist/main`.
- Prisma client import là `@prisma/client` (không custom output) → phải `prisma generate` **trước** `npm run build`.
- `prisma7.config.ts` đọc `DATABASE_URL`; `prisma generate` không cần DB sống.
- `.env` keys: `NODE_ENV, PORT, DATABASE_URL, JWT_SECRET, JWT_ISSUER, JWT_AUDIENCE`; `src/config/env.validation.ts`
  bắt buộc tất cả khi boot (zod), `JWT_SECRET` ≥ 32 ký tự.
- `.dockerignore` hiện có (136B): `node_modules dist coverage .git .gitignore .env* *.md .vscode .idea *.tsbuildinfo`.
- Đáp án cũ (commit `f7afe45`): 4 stage `build / deps / migrate / runtime` + compose `db / migrate / app`.

## Những gì đã chứng minh được trong lượt này

Bản Dockerfile hiện tại của user:

```dockerfile
FROM node:26 AS builder
WORKDIR /src/app/
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate &
```

- Build báo **FINISHED** nhưng đó là build "giả": `&` chạy generate xuống background, layer kết thúc
  trước khi generate xong, exit code lấy của shell → không có `dist/`, không verify gì cả.
- Lỗi người dùng gặp:
  - `npm generate prisma` → `Unknown command: "generate"` (npm chỉ chạy script, không có subcommand `generate`).
  - `npx generate prisma` → tải nhầm package `generate@0.14.0` (gyp/scaffold tool) → `Cannot find generator: "prisma"`.
    Đúng phải là `npx prisma generate`.
- Trả lời của user: câu 1 chưa chính xác (mọi base `node:*` đều có `npm`, kể cả alpine/slim vì image node
  cài sẵn npm), câu 2 và 3 đúng, câu 4 sai (`app.listen(port)` bind `0.0.0.0` mặc định — cần phân biệt
  bind address vs URL bạn gõ trên host).

## Bước tiếp theo ngay lập tức (bước 1 hoàn chỉnh)

User sửa Dockerfile trong session gõ code (không phải plan mode):

1. Đổi `&` thành chạy tuần tự: `RUN npx prisma generate` rồi `RUN npm run build`.
2. Đổi `node:26` → `node:24-alpine` (khớp dev `v26`? — chốt: dùng `node:24-alpine` để học khác biệt alpine;
   nếu `npm ci` fail vì thiếu gói native như `argon2`, đó là bài học bước 1b về `build-base`/prebuilt).
3. Thêm `CMD ["node", "dist/src/main.js"]` (đường dẫn có `src/`).
4. Verify:
   ```bash
   docker build -t learn-nestjs:s1 .
   docker run --rm -e NODE_ENV=production learn-nestjs:s1
   ```
   Kỳ vọng: log `Application is running on: http://localhost:3000` rồi crash ở Prisma connect
   (`DATABASE_URL` thiếu) — **thấy log đó là pass bước 1**.

## Lộ trình các bước (mỗi bước = một mốc chạy được)

| Bước | Khái niệm | Điều kiện pass |
|---|---|---|
| 1 | `build` vs `run`, `WORKDIR`, `COPY` layering, `npm ci`, `CMD` | container in log Nest start (crash Prisma chấp nhận) |
| 2 | Multi-stage `build` → `runtime`, copy `dist` + prod `node_modules` | image nhỏ hơn hẳn; `docker run --rm img sh -c 'ls dist/src/main.js'` |
| 3 | `.dockerignore` đúng + cache layering | sửa 1 file `.ts` → build lại chỉ chạy lại `COPY . .` + `npm run build` |
| 4 | `USER node`, `EXPOSE 3000`, `NODE_ENV=production` | `docker run --rm img id` → `uid=1000(node)`; app vẫn start |
| 5 | Compose service `db` (postgres:17-alpine) + healthcheck | `docker compose up -d db` → healthy; `psql` từ host vào được port 5433 |
| 6 | Compose service `migrate` (stage riêng có Prisma CLI devDep) + `service_healthy` | `prisma migrate deploy` xanh, DB có bảng |
| 7 | Compose service `app` + `service_completed_successfully` + `curl :3000/API` | Swagger 200, đăng ký user qua API thành công |

## Bẫy đã biết phải cảnh báo user (sẽ gặp đúng thứ tự)

- `dist/main.js` vs `dist/src/main.js` (rootDir `"."`).
- Prisma client nằm ở `node_modules/.prisma/client` + `@prisma/client` → stage runtime phải chạy lại
  `prisma generate` sau `npm ci --omit=dev`, hoặc copy `node_modules/.prisma` + `@prisma/client` từ build stage.
- `npm ci --omit=dev --ignore-scripts` làm **mất** generated client (generate là lifecycle script).
- Prisma CLI là devDependency → stage runtime không migrate được → phải có stage `migrate` riêng (bài học cốt lõi bước 6).
- `env_file: .env` trong compose vẫn đè bởi `environment:` cùng key.
- Node 24/26 + `argon2` cần prebuilt binary; alpine musl có thể không có → phải cài `python3 make g++` hoặc dùng `node:24-slim`.
- ESM + `nodenext`: import `.js` trong TS; chạy `node dist/src/main.js` chứ không `nest start`.

## Validation plan

Mỗi bước: build → run → in ra bằng chứng (log hoặc `ls`/`id`/`curl`) → mới mở bước sau. Không gộp bước.
Đối chiếu cuối cùng với đáp án `git show f7afe45:Dockerfile` và `f7afe45:docker-compose.yml`, giải thích
từng chỗ khác và mở rộng (healthcheck, migration ordering, `.dockerignore` cho `.env`).

## Out of scope

- CI/CD, registry push, k8s, tối ưu build cache nâng cao (BuildKit cache mount).
- Sửa code app (`src/**`) trừ khi bước 4 cần log bind address để chứng minh.

## Việc agent chỉ ra cho user tự làm (không agent làm hộ)

- Gõ/sửa `Dockerfile`, `docker-compose.yml`.
- Chạy `docker build`, `docker run`, `docker compose up`, `curl` — agent đọc output và chấm.
