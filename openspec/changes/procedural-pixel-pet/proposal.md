## Why

补齐每人 idle/walk/grab/release 等 PNG 依赖出图，周期太长且难保证透明底与锚点一致。项目已用 Pixi 渲染，瓶颈在素材生产。需要一套「同一骨架换装」、用代码绘制的角色系统，先用几何占位跑通动画，再升级到像素零件，观感对照现有 v6 立绘。

## What Changes

- 新增 Pixi 程序化桌宠：共享骨骼树 + 动画关键帧 + INTJ/ESFP 色板（Phase 1 Graphics；Phase 2 像素零件）。
- `PetRenderer` 改为驱动 `ProceduralPet`，对外仍服务 FSM / 漫游 / 拖拽；交互目标从单一 PNG `Sprite` 扩展为可点击的根 `Container`（可能 **BREAKING** 对 `getSprite(): Sprite` 的类型假设）。
- 运行时默认不再依赖 `public/characters/**` 动作帧 fallback；v6 portrait 仅作人工对照。
- 更新人物资产规范：从「每人约 20 帧 PNG」转向「零件 + 色板 + 共用 clips」。
- 不改动气泡 / 托盘 / 话术核心逻辑（除非 hit 区域需对齐）。

## Capabilities

### New Capabilities

- `procedural-pet-render`: 程序化骨架、皮肤（Graphics→像素）、状态动画与人格换装的渲染契约。

### Modified Capabilities

- （无现有 openspec main specs；人物 PNG 帧加载行为由本变更在实现上替换，规范以新 capability 为准。）

## Impact

- 代码：`src/pet/PetRenderer.ts`、新增 `src/pet/procedural/**`；`DragGrabController` / `main.ts` 若依赖 `Sprite` 类型需适配。
- 测试：帧 URL fallback 测试可能标为 legacy；新增骨架/插值/clip 映射单测。
- 资产：`docs/character-ui-asset-spec.md` 后续修订；大 PNG 可保留仓库作参考但不进运行时热路径。
- 依赖：仍为现有 `pixi.js`，不新增渲染库。
