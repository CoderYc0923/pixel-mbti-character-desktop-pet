## Context

桌宠前端用 PixiJS 在透明 Tauri 窗里渲染角色。当前 `PetRenderer` 按人格加载 `portrait` / `idle_00` 等 PNG，缺帧则 fallback；完整动作集依赖出图，周期不可接受。v6 portrait 已锁定为视觉参考。BehaviorFsm、Roamer、DragGrab 已依赖 `setState` / `setFacing` / `setPersonality` 与可交互显示对象。

约束：不新增渲染库；首期仅 INTJ + ESFP；先验证动画再抠像素观感。

## Goals / Non-Goals

**Goals:**

- 共享骨骼 + 换装皮肤，用代码绘制角色。
- Phase 1 Graphics 占位跑通四态动画与换人格；Phase 2 同挂点换像素零件。
- 保持 FSM / 漫游 / 拖拽通过稳定渲染门面工作。
- 新动画以 clip 数据扩展，不依赖新 PNG 集。

**Non-Goals:**

- AI 批量生成动作帧。
- 一次做完 16 人格美术。
- 本变更内修复 Windows 透明窗 / 拖拽系统问题（可并行另案）。
- 改写气泡、托盘、话术调度。

## Decisions

1. **先 Graphics 后像素零件（同一骨架）**  
   - 为何：最快验证走动/抓取时间轴；皮肤可替换而不重做 clips。  
   - 备选：一上来就写像素矩阵（慢）、或继续出 PNG（否决）。

2. **`PetRenderer` 门面保留，内部换 `ProceduralPet`**  
   - 为何：减少对 Roamer/DragGrab/main 的涟漪修改。  
   - 备选：新建并行渲染路径（双维护，否决）。

3. **动画 = 关节关键帧数据，与皮肤解耦**  
   - 为何：后期创新动画只加 clip。  
   - 备选：每态一张整图（回到出图瓶颈，否决）。

4. **交互目标改为根 Container（或显式 hit area）**  
   - 为何：程序化角色是多 DisplayObject，不再是单 Sprite。  
   - **BREAKING**：`getSprite(): Sprite` 可能放宽类型；调用方改绑 `getInteractive()` / Container。

5. **运行时不加载 v6 大 PNG**  
   - 为何：去掉不透明 RGB 底与体积问题；portrait 仅人工对照。  
   - 备选：立绘保留、动作程序化（观感割裂，本变更不选）。

## Risks / Trade-offs

- [Phase 1 太丑影响判断] → 明确 Phase 1 只验收「动起来」；好看在 Phase 2。  
- [类型 BREAKING] → 一次改完 attach 点；单测覆盖交互对象存在。  
- [像素零件手搓仍耗时] → 范围锁两人格；零件复用骨架；色板先对齐辨识度。  
- [旧 resolveFrameUrl 测试] → 标 legacy 或改测 procedural 契约。

## Migration Plan

1. 落地骨架 + AnimationPlayer + GraphicsSkin；接线 PetRenderer。  
2. 人工验收四态与换色；漫游/拖拽冒烟。  
3. 实现 PixelSkin 与 INTJ/ESFP 零件；关掉运行时 PNG 热路径。  
4. 修订 `docs/character-ui-asset-spec.md`。  
5. Rollback：保留 git 上旧 PetRenderer PNG 路径；feature 可短期双路径开关（可选，非必须）。

## Open Questions

- Phase 1 是否提供配置开关回退旧 PNG（默认否；需要时再加）。  
- `talk` 态是否纳入首期 clips（规格有 talk；MVP 可与 idle 共用，后续加）。
