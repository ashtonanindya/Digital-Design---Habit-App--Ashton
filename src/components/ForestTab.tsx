import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, ForestPlant, ShopItem, PLANT_IMAGES, BossState } from '../types';
import { 
  Sprout, 
  PlusCircle, 
  Trash2, 
  Grid, 
  Check, 
  RotateCw, 
  Sparkles, 
  Droplet, 
  Eye, 
  Info,
  BookOpen,
  Award,
  CheckCircle,
  Upload,
  FileText,
  ChevronRight,
  Compass,
  HelpCircle,
  Flame,
  User,
  Zap,
  Layers,
  CheckCircle2,
  XCircle
} from 'lucide-react';

interface ForestTabProps {
  profile: UserProfile;
  setProfile: (profile: UserProfile) => void;
  plants: ForestPlant[];
  setPlants: (plants: ForestPlant[]) => void;
  shopItems: ShopItem[];
  setShopItems: (items: ShopItem[]) => void;
  addToast: (msg: string) => void;
  boss: BossState | null;
  tasks?: any[];
  setTasks?: (tasks: any[]) => void;
}

// Dimensions and specs for all placeable plants & animals
export interface ItemSpec {
  size: number;
  width: number;
  height: number;
  name: string;
}

export const ITEM_SIZES: Record<string, number> = {
  flower: 1,
  fern: 1,
  shrub: 2,
  conifer: 3,
  fox: 2,
  squirrel: 1,
  raccoon: 2,
  deer: 2,
};

export const ITEM_SPECS: Record<string, ItemSpec> = {
  flower: { size: 1, width: 34, height: 34, name: 'Bloom Orchid' },
  fern: { size: 1, width: 32, height: 32, name: 'Ancient Fern' },
  shrub: { size: 2, width: 44, height: 44, name: 'Amber Deciduous' },
  conifer: { size: 3, width: 68, height: 76, name: 'Conifer Pine' },
  fox: { size: 2, width: 46, height: 46, name: 'Sleek Fox' },
  squirrel: { size: 1, width: 32, height: 32, name: 'Pudge Squirrel' },
  raccoon: { size: 2, width: 46, height: 46, name: 'Geometric Raccoon' },
  deer: { size: 2, width: 52, height: 52, name: 'Guardian Deer' }
};

// Isometric coordinate node for A* routing
interface GridNode {
  row: number;
  col: number;
  g: number;
  h: number;
  f: number;
  parent: GridNode | null;
}

export default function ForestTab({
  profile,
  setProfile,
  plants,
  setPlants,
  shopItems,
  setShopItems,
  addToast,
  boss,
  tasks,
  setTasks,
}: ForestTabProps) {
  // Support default initializers for custom reading fields safely
  const playerFloor = (profile as any).currentFloor ?? 2;
  const playerEnergy = (profile as any).energy ?? 15;
  const berriesCollected = (profile as any).berriesCount ?? 0;

  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [plantingType, setPlantingType] = useState<keyof typeof ITEM_SPECS | null>(null);
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [movingPlantId, setMovingPlantId] = useState<string | null>(null);
  const [hoveredTile, setHoveredTile] = useState<{ row: number; col: number } | null>(null);

  const isPlantActive = !!(boss && boss.hp > 0 && (!boss.cooldownUntil || boss.cooldownUntil < Date.now()));

  // Automatically reset edit mode if boss is active
  useEffect(() => {
    if (isPlantActive && isEditMode) {
      setIsEditMode(false);
      setSelectedPlantId(null);
      setPlantingType(null);
      setMovingPlantId(null);
    }
  }, [isPlantActive, isEditMode]);
  
  // Interactive mini-states for micro-animations
  const [playingAnimId, setPlayingAnimId] = useState<string | null>(null);
  const [playingAnimType, setPlayingAnimType] = useState<'jump' | 'wiggle' | null>(null);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [bubblePos, setBubblePos] = useState<{ x: number; y: number } | null>(null);

  // Smooth Movement Walking Path state
  const [walkingPath, setWalkingPath] = useState<{ row: number; col: number }[]>([]);
  const [isWalking, setIsWalking] = useState<boolean>(false);

  // Harvesting popup values running concurrently inside isometric canvas viewbox
  const [activePops, setActivePops] = useState<{ id: string; text: string; x: number; y: number }[]>([]);

  // Reading panel modal/quest state
  const [showReadingModal, setShowReadingModal] = useState<boolean>(false);
  const [bookTitle, setBookTitle] = useState<string>(() => {
    return localStorage.getItem('brainwork_last_book_title') || 'The Hobbit';
  });
  const [lastReadPage, setLastReadPage] = useState<number>(() => {
    const saved = localStorage.getItem('brainwork_last_book_page');
    return saved ? parseInt(saved, 10) : 34;
  });
  const [currentReadPage, setCurrentReadPage] = useState<number>(() => {
    const saved = localStorage.getItem('brainwork_last_book_page');
    const lp = saved ? parseInt(saved, 10) : 34;
    return lp + 10;
  });
  const [textSummary, setTextSummary] = useState<string>('');

  // AI Verification state
  const [aiVerifying, setAiVerifying] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiVerifiedPayload, setAiVerifiedPayload] = useState<{
    detectedPage: number;
    snippet: string;
    quiz?: {
      question: string;
      options: string[];
      correctIndex: number;
    };
  } | null>(null);

  // Pop quiz interaction state
  const [selectedAnswerIndex, setSelectedAnswerIndex] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [isQuizCorrect, setIsQuizCorrect] = useState<boolean>(false);

  // Preset mock reading snippets trigger for seamless user testing
  const MOCK_SAMPLES = [
    {
      title: 'The Hobbit',
      lastPg: 0,
      currPg: 10,
      preview: 'In a hole in the ground there lived a hobbit...',
      text: 'In a hole in the ground there lived a hobbit. Not a nasty, dirty, wet hole, filled with the ends of worms and an oozy smell, nor yet a dry, bare, sandy hole with nothing in it to sit down on or to eat: it was a hobbit-hole, and that means comfort.',
    },
    {
      title: 'Atomic Habits',
      lastPg: 40,
      currPg: 55,
      preview: 'Every action you take is a vote for the type of person...',
      text: 'Every action you take is a vote for the type of person you wish to become. No single instance will transform your beliefs, but as the votes build up, so does the proof of your new identity.',
    },
    {
      title: 'Harry Potter',
      lastPg: 150,
      currPg: 165,
      preview: 'The wand chooses the wizard, Mr. Potter...',
      text: 'The wand chooses the wizard, Mr. Potter. It is not always clear why, but I think we can expect great things from you.',
    }
  ];

  // Helper: Trigger floating popup
  const addFloatPopup = (text: string, x: number, y: number) => {
    const id = `${Date.now()}_${Math.random()}`;
    setActivePops(prev => [...prev, { id, text, x, y }]);
    setTimeout(() => {
      setActivePops(prev => prev.filter(p => p.id !== id));
    }, 1500);
  };

  // Soundless speech bubble clearer
  useEffect(() => {
    if (bubbleText) {
      const timer = setTimeout(() => {
        setBubbleText(null);
        setBubblePos(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [bubbleText]);

  // Coordinates Mapping: Converts row and col index on our 8x8 isometric canvas into SVG px/py coordinate
  const getIsometricPos = (row: number, col: number) => {
    const centerX = 200;
    const startY = 95;
    const halfWidth = 19; // tile width ~ 38
    const halfHeight = 9.5; // tile height ~ 19
    return {
      x: centerX + (col - row) * halfWidth,
      y: startY + (row + col) * halfHeight
    };
  };

  // Coordinates Reverse Mapping: Converts click coordinates inside the 400x230 SVG frame into row/col indices
  const coordsToGrid = (pxVal: number, pyVal: number) => {
    const dColRow = (pxVal - 200) / 19;
    const sRowCol = (pyVal - 95) / 9.5;
    const col = Math.round((dColRow + sRowCol) / 2);
    const row = Math.round((sRowCol - dColRow) / 2);
    return {
      row: Math.max(0, Math.min(7, row)),
      col: Math.max(0, Math.min(7, col))
    };
  };

  // Calculates the physical bottom-center coordinates for an item of a specific footprint size
  const getItemPosition = (row: number, col: number, size: number) => {
    const centerRow = row + (size - 1) / 2;
    const centerCol = col + (size - 1) / 2;
    const pos = getIsometricPos(centerRow, centerCol);
    return { px: pos.x, py: pos.y };
  };

  // Checks bounds & overlap collisions recursively to protect structural sandbox spacing
  const checkCollision = (
    candidate: { row: number; col: number; size: number; id?: string },
    items: ForestPlant[]
  ) => {
    // Check boundaries limits (cannot overflow 8x8)
    if (candidate.row < 0 || candidate.row + candidate.size > 8 || candidate.col < 0 || candidate.col + candidate.size > 8) {
      return true;
    }

    for (const item of items) {
      if (item.id === candidate.id) continue;
      const itemSize = ITEM_SIZES[item.type] || 1;
      const itemRow = item.gridRow ?? 0;
      const itemCol = item.gridCol ?? 0;

      // Detect intersecting bounding intervals
      const rowOverlap =
        Math.max(candidate.row, itemRow) < Math.min(candidate.row + candidate.size, itemRow + itemSize);
      const colOverlap =
        Math.max(candidate.col, itemCol) < Math.min(candidate.col + candidate.size, itemCol + itemSize);

      if (rowOverlap && colOverlap) {
        return true;
      }
    }
    return false;
  };

  // A* Pathfinding Logic finding paths around placed obstacles for size-2 player character (Stag)
  const findPath = (
    startRow: number,
    startCol: number,
    endRow: number,
    endCol: number,
    size: number,
    obstacles: ForestPlant[]
  ): { row: number; col: number }[] | null => {
    if (startRow === endRow && startCol === endCol) return [];

    const openList: GridNode[] = [];
    const closedSet = new Set<string>();

    const heuristic = (r1: number, c1: number, r2: number, c2: number) => {
      return Math.abs(r1 - r2) + Math.abs(c1 - c2);
    };

    const startNode: GridNode = {
      row: startRow,
      col: startCol,
      g: 0,
      h: heuristic(startRow, startCol, endRow, endCol),
      f: heuristic(startRow, startCol, endRow, endCol),
      parent: null
    };

    openList.push(startNode);

    while (openList.length > 0) {
      openList.sort((a, b) => a.f - b.f);
      const current = openList.shift()!;
      const key = `${current.row},${current.col}`;
      closedSet.add(key);

      if (current.row === endRow && current.col === endCol) {
        const path: { row: number; col: number }[] = [];
        let curr: GridNode | null = current;
        while (curr) {
          path.push({ row: curr.row, col: curr.col });
          curr = curr.parent;
        }
        return path.reverse().slice(1); // Exclude the start position
      }

      // 4 orthogonal movements in grid row/col coordinates (diagonal routes on-screen)
      const neighbors = [
        { r: -1, c: 0 },
        { r: 1, c: 0 },
        { r: 0, c: -1 },
        { r: 0, c: 1 }
      ];

      for (const dir of neighbors) {
        const nextRow = current.row + dir.r;
        const nextCol = current.col + dir.c;
        const nextKey = `${nextRow},${nextCol}`;

        // Ensure target is fully inside grid limits for a size 2 actor
        if (nextRow < 0 || nextRow + size > 8 || nextCol < 0 || nextCol + size > 8) continue;
        if (closedSet.has(nextKey)) continue;

        // Collision check (ignoring the player character 'guardian_deer' itself)
        const collides = checkCollision({ row: nextRow, col: nextCol, size, id: 'guardian_deer' }, obstacles);
        if (collides) continue;

        const gCost = current.g + 1;
        const hCost = heuristic(nextRow, nextCol, endRow, endCol);
        const fCost = gCost + hCost;

        const existingOpen = openList.find(n => n.row === nextRow && n.col === nextCol);
        if (existingOpen) {
          if (gCost < existingOpen.g) {
            existingOpen.g = gCost;
            existingOpen.f = fCost;
            existingOpen.parent = current;
          }
        } else {
          openList.push({
            row: nextRow,
            col: nextCol,
            g: gCost,
            h: hCost,
            f: fCost,
            parent: current
          });
        }
      }
    }

    return null; // Path is blocked
  };

  // Walking step updates occurring over timers block-by-block
  useEffect(() => {
    if (walkingPath.length === 0) {
      setIsWalking(false);
      return;
    }

    setIsWalking(true);
    const timer = setTimeout(() => {
      const nextStep = walkingPath[0];
      const prevDeer = plants.find(p => p.id === 'guardian_deer');
      if (prevDeer) {
        const currentR = prevDeer.gridRow ?? 3;
        const currentC = prevDeer.gridCol ?? 3;

        // Mirror orientation calculation based on horizontal project delta
        const currentIsoX = currentC - currentR;
        const nextIsoX = nextStep.col - nextStep.row;
        const shouldFlip = nextIsoX < currentIsoX;

        setPlants(plants.map(p => p.id === 'guardian_deer'
          ? { ...p, gridRow: nextStep.row, gridCol: nextStep.col, flipX: shouldFlip }
          : p
        ));
      }
      setWalkingPath(prev => prev.slice(1));
    }, 280); // Step movement interpolation speed

    return () => clearTimeout(timer);
  }, [walkingPath, plants]);

  // WANDERING & FOLLOWING LOGIC: Companion items step towards the main deer occasionally
  useEffect(() => {
    if (isEditMode || isWalking) return;

    const interval = setInterval(() => {
      // Isolate active small companion animals placed on the clearing grid
      const anims = plants.filter(p => p.id !== 'guardian_deer' && ['fox', 'squirrel', 'raccoon'].includes(p.type));
      if (anims.length === 0) return;

      const playerDeer = plants.find(p => p.id === 'guardian_deer');
      if (!playerDeer) return;

      const dr = playerDeer.gridRow ?? 3;
      const dc = playerDeer.gridCol ?? 3;

      // Select a random companion to walk/follow
      const luckyAnim = anims[Math.floor(Math.random() * anims.length)];
      const size = ITEM_SIZES[luckyAnim.type] || 1;
      const cr = luckyAnim.gridRow ?? 0;
      const cc = luckyAnim.gridCol ?? 0;

      // Calculate path direction towards the deer
      const distRow = dr - cr;
      const distCol = dc - cc;

      const dirs: { r: number; c: number }[] = [];
      if (Math.abs(distRow) > 1 || Math.abs(distCol) > 1) {
        // Too far! Step closer to deer to follow it
        if (distRow !== 0) {
          dirs.push({ r: distRow > 0 ? 1 : -1, c: 0 });
        }
        if (distCol !== 0) {
          dirs.push({ r: 0, c: distCol > 0 ? 1 : -1 });
        }
      } else {
        // Safe distance! Just wander nearby randomly
        dirs.push({ r: -1, c: 0 }, { r: 1, c: 0 }, { r: 0, c: -1 }, { r: 0, c: 1 });
      }

      if (dirs.length === 0) return;

      // Shuffle/pick direction to try
      const tries = dirs.sort(() => Math.random() - 0.5);
      for (const d of tries) {
        const tr = cr + d.r;
        const tc = cc + d.c;
        if (tr >= 0 && tr + size <= 8 && tc >= 0 && tc + size <= 8) {
          const collides = checkCollision({ row: tr, col: tc, size, id: luckyAnim.id }, plants);
          if (!collides) {
            setPlants(plants.map(p => p.id === luckyAnim.id
              ? { ...p, gridRow: tr, gridCol: tc, flipX: d.c < 0 || (d.r > 0 ? !p.flipX : p.flipX) }
              : p
            ));
            break;
          }
        }
      }
    }, 4000); // Livelier updates

    return () => clearInterval(interval);
  }, [plants, isEditMode, isWalking]);

  // Fetch deer metadata based on XP
  const xp = profile.xp;
  let deerLabel = 'Fawn';
  let deerImgUrl = "https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779410847/fawn.png";

  if (xp > 1000) {
    deerLabel = 'Adult Guardian';
    deerImgUrl = "https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779411103/Screenshot_2026-05-22_074919_f2p2pr_e03d3d.png";
  } else if (xp > 500) {
    deerLabel = 'Young Deer';
    deerImgUrl = "https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779410992/fawn2.png";
  }

  const getDeerName = (xp: number) => {
    if (xp > 1000) return 'Adult Guardian Stag';
    if (xp > 500) return 'Young Forest Buck';
    return 'Forest Fawn';
  };

  // Determine dynamic clearing background based on XP levels
  let forestBackgroundUrl = "https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779411588/Screenshot_2026-05-22_075923_zwsfg6.png";
  if (xp <= 500) {
    forestBackgroundUrl = "https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779929919/Screenshot_2026-05-28_075758_cygwap.png";
  } else if (xp <= 1000) {
    forestBackgroundUrl = "https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779929976/Gemini_Generated_Image_lywpe1lywpe1lywp_wsablx.png";
  }

  // Automatic Migration: Converts legacy free-form plants to exact grid coordinates, and spawns the primary Evolving Deer
  useEffect(() => {
    let changed = false;
    const updated = plants.map((plant) => {
      // If the plant is missing structured row/col, map it to the nearest available tile
      if (plant.gridRow === undefined || plant.gridCol === undefined) {
        const mapped = coordsToGrid((plant.x / 100) * 400, (plant.y / 100) * 230);
        let targetRow = mapped.row;
        let targetCol = mapped.col;
        const size = ITEM_SIZES[plant.type] || 1;

        // Ensure no collisions, otherwise resolve nearby
        const collides = checkCollision({ row: targetRow, col: targetCol, size, id: plant.id }, plants);
        if (collides) {
          let foundFree = false;
          for (let r = 0; r < 8 && !foundFree; r++) {
            for (let c = 0; c < 8 && !foundFree; c++) {
              if (!checkCollision({ row: r, col: c, size, id: plant.id }, plants)) {
                targetRow = r;
                targetCol = c;
                foundFree = true;
              }
            }
          }
        }

        changed = true;
        return {
          ...plant,
          gridRow: targetRow,
          gridCol: targetCol,
        };
      }
      return plant;
    });

    // Enforce strictly only 1 Evolving Guardian Deer/Stag avatar on the clearing
    const allDeer = updated.filter(p => p.type === 'deer');
    if (allDeer.length > 1) {
      const preserved = updated.filter(p => p.type !== 'deer' || p.id === 'guardian_deer');
      setPlants(preserved);
      return;
    }

    const hasDeer = updated.some(p => p.type === 'deer');
    if (!hasDeer) {
      let deerRow = 3;
      let deerCol = 3;
      let foundDeerSpot = false;
      for (let r = 2; r < 6 && !foundDeerSpot; r++) {
        for (let c = 2; c < 6 && !foundDeerSpot; c++) {
          if (!checkCollision({ row: r, col: c, size: 2 }, updated)) {
            deerRow = r;
            deerCol = c;
            foundDeerSpot = true;
          }
        }
      }

      updated.push({
        id: 'guardian_deer',
        type: 'deer',
        name: getDeerName(xp),
        x: 50,
        y: 50,
        purity: 1.0,
        gridRow: deerRow,
        gridCol: deerCol,
        flipX: false,
      });
      changed = true;
    } else {
      // Sync active Deer name based on changing XP levels
      const deerIdx = updated.findIndex(p => p.id === 'guardian_deer');
      if (deerIdx !== -1 && updated[deerIdx].name !== getDeerName(xp)) {
        updated[deerIdx] = {
          ...updated[deerIdx],
          name: getDeerName(xp),
        };
        changed = true;
      }
    }

    if (changed) {
      setPlants(updated);
    }
  }, [plants, xp]);

  // Rotates/flips species horizontally (mirror scaling)
  const handleRotatePlant = (id: string) => {
    setPlants(plants.map(p => p.id === id ? { ...p, flipX: !p.flipX } : p));
    addToast('🔄 Flipped the visual facing direction of your wildlife/plant.');
  };

  const handleDeletePlant = (id: string, name: string) => {
    const target = plants.find(p => p.id === id);
    if (!target) return;

    if (target.id === 'guardian_deer' || target.type === 'deer') {
      addToast('⚠️ The Evolving Guardian Deer/Stag is your loyal companion and cannot be deleted!');
      return;
    }

    setPlants(plants.filter(p => p.id !== id));
    if (selectedPlantId === id) setSelectedPlantId(null);
    if (movingPlantId === id) setMovingPlantId(null);

    // Refund the species back to the backpack inventory count
    const updatedShopItems = shopItems.map(item => {
      if (item.id === target.type) {
        return {
          ...item,
          inventoryCount: (item.inventoryCount ?? 0) + 1
        };
      }
      return item;
    });
    setShopItems(updatedShopItems);

    addToast(`🗑️ Safely pruned ${name} from your clearing and returned it to your Backpack inventory.`);
  };

  const handleNourishPlant = (id: string, name: string) => {
    setPlants(plants.map(p => {
      if (p.id === id) {
        const nextPurity = Math.min(1.0, p.purity + 0.15);
        return { ...p, purity: nextPurity };
      }
      return p;
    }));
    setProfile({
      ...profile,
      xp: profile.xp + 15
    });
    addToast(`💧 Sprinkled spring water on ${name}! Growth boosted (+15 XP)`);
  };

  // Locate shop items to check quantities in backpack
  const getBackpackCount = (id: string) => {
    const item = shopItems.find(i => i.id === id);
    return item ? (item.inventoryCount ?? 0) : 0;
  };

  const coniferCount = getBackpackCount('conifer');
  const shrubCount = getBackpackCount('shrub');
  const fernCount = getBackpackCount('fern');
  const flowerCount = getBackpackCount('flower');
  const foxCount = getBackpackCount('fox');
  const squirrelCount = getBackpackCount('squirrel');
  const raccoonCount = getBackpackCount('raccoon');

  // Unified Sandbox Inventory: Render only species where they have > 0 unplaced quantities in backpack
  const placeableInventory = [
    { id: 'conifer', name: 'Conifer Sapling', count: coniferCount },
    { id: 'shrub', name: 'Amber Deciduous', count: shrubCount },
    { id: 'fern', name: 'Ancient Fern', count: fernCount },
    { id: 'flower', name: 'Bloom Orchid', count: flowerCount },
    { id: 'fox', name: 'Sleek Fox Companion', count: foxCount },
    { id: 'squirrel', name: 'Pudge Squirrel', count: squirrelCount },
    { id: 'raccoon', name: 'Geometric Raccoon', count: raccoonCount },
  ].filter(item => item.count > 0);

  // Handle clicking on the SVG canvas area
  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!hoveredTile) return;

    // A. Placing a new Item
    if (plantingType) {
      const size = ITEM_SIZES[plantingType] || 1;
      const isColliding = checkCollision({ row: hoveredTile.row, col: hoveredTile.col, size }, plants);

      if (isColliding) {
        addToast('⚠️ This placement overlaps with another grid element or goes out of bounds!');
        return;
      }

      const newPlant: ForestPlant = {
        id: `${plantingType}_${Date.now()}`,
        type: plantingType as any,
        name: ITEM_SPECS[plantingType].name,
        x: 50,
        y: 50,
        purity: 1.0,
        gridRow: hoveredTile.row,
        gridCol: hoveredTile.col,
        flipX: false
      };

      // Decrement the backpack count for the placed species
      const updatedShopItems = shopItems.map(item => {
        if (item.id === plantingType) {
          const currentCount = item.inventoryCount ?? 0;
          return {
            ...item,
            inventoryCount: Math.max(0, currentCount - 1)
          };
        }
        return item;
      });
      setShopItems(updatedShopItems);

      setPlants([...plants, newPlant]);
      setProfile({
        ...profile,
        xp: profile.xp + 45
      });
      addToast(`🌱 Success: Planted a fresh ${newPlant.name}! (+45 XP)`);
      setPlantingType(null);
      return;
    }

    // B. Re-locating / Placing a picked up item in edit mode
    if (movingPlantId) {
      const targetPlant = plants.find(p => p.id === movingPlantId);
      if (!targetPlant) return;

      const size = ITEM_SIZES[targetPlant.type] || 1;
      const isColliding = checkCollision({ row: hoveredTile.row, col: hoveredTile.col, size, id: movingPlantId }, plants);

      if (isColliding) {
        addToast('⚠️ Spot occupied! Select a vacant tile on the diamond clearing.');
        return;
      }

      setPlants(plants.map(p => p.id === movingPlantId
        ? { ...p, gridRow: hoveredTile.row, gridCol: hoveredTile.col }
        : p
      ));
      addToast(`🔄 Placed ${targetPlant.name} at row ${hoveredTile.row + 1}, col ${hoveredTile.col + 1}.`);
      setMovingPlantId(null);
      return;
    }

    // C. Non-edit mode clicks should walk or trigger harvest on berry-bushes (shrubs) or toggle companion speech
    if (!isEditMode) {
      // Find if clicking on an existing plant item cell
      const clickedPlant = plants.find(p => {
        const itemSize = ITEM_SIZES[p.type] || 1;
        const r = p.gridRow ?? 0;
        const c = p.gridCol ?? 0;
        return hoveredTile.row >= r && hoveredTile.row < r + itemSize &&
               hoveredTile.col >= c && hoveredTile.col < c + itemSize;
      });

      if (clickedPlant) {
        // If clicking a Shrub (amber deciduous berry bush): Harvest Mechanic!
        if (clickedPlant.type === 'shrub') {
          const { px, py } = getItemPosition(clickedPlant.gridRow ?? 0, clickedPlant.gridCol ?? 0, 2);
          addFloatPopup('+1 Berry 🍒', px, py - 30);
          
          // Increment tracking properties inside profile
          const updatedBerries = berriesCollected + 1;
          setProfile({
            ...profile,
            xp: profile.xp + 10,
            seeds: profile.seeds + 5,
            ...({ berriesCount: updatedBerries } as any)
          });
          addToast('🍒 Harvested premium forest berries! (+10 XP, +5 Seeds)');
          
          // Triggers wiggle
          setPlayingAnimId(clickedPlant.id);
          setPlayingAnimType('wiggle');
          setTimeout(() => {
            setPlayingAnimId(null);
            setPlayingAnimType(null);
          }, 600);
        } else {
          // Speak or trigger custom companion details
          const { px, py } = getItemPosition(clickedPlant.gridRow ?? 0, clickedPlant.gridCol ?? 0, ITEM_SIZES[clickedPlant.type] || 1);
          handleItemTapInView(clickedPlant, px, py);
        }
      } else {
        // Empty space clicked while in VIEW mode: Walk there! (Smooth pathfinding routing)
        const playerDeer = plants.find(p => p.id === 'guardian_deer');
        if (playerDeer) {
          const currentR = playerDeer.gridRow ?? 3;
          const currentC = playerDeer.gridCol ?? 3;

          // Target is centered on clicked tile (size 2 top-left adjusts)
          // Since the player character has size 2, let's target the hovered 2x2 top-left spot.
          // Adjust to see if it collides. If clicked coordinate collides, fallback.
          let targetR = Math.max(0, Math.min(6, hoveredTile.row));
          let targetC = Math.max(0, Math.min(6, hoveredTile.col));

          // Run collision check for target
          let spaceBlocked = checkCollision({ row: targetR, col: targetC, size: 2, id: 'guardian_deer' }, plants);
          if (spaceBlocked) {
            // Find nearby vacant spot
            let found = false;
            for (let r = Math.max(0, targetR - 1); r <= Math.min(6, targetR + 1) && !found; r++) {
              for (let c = Math.max(0, targetC - 1); c <= Math.min(6, targetC + 1) && !found; c++) {
                if (!checkCollision({ row: r, col: c, size: 2, id: 'guardian_deer' }, plants)) {
                  targetR = r;
                  targetC = c;
                  spaceBlocked = false;
                  found = true;
                }
              }
            }
          }

          if (!spaceBlocked) {
            const path = findPath(currentR, currentC, targetR, targetC, 2, plants);
            if (path) {
              setWalkingPath(path);
              setIsWalking(true);
            } else {
              addToast('🌲 Path blocked by trees or companions. Clear a route!');
            }
          } else {
            addToast('⚠️ This section is completely occupied!');
          }
        }
      }
    }
  };

  // Mouse move updates to compute hover states dynamically
  const handleCanvasMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 400;
    const py = ((e.clientY - rect.top) / rect.height) * 230;
    const tile = coordsToGrid(px, py);
    setHoveredTile(tile);
  };

  // Primary Sorting: Depth Order Logic based on row + col ascending
  const sortedPlants = [...plants].sort((a, b) => {
    const rA = a.gridRow ?? 0;
    const cA = a.gridCol ?? 0;
    const rB = b.gridRow ?? 0;
    const cB = b.gridCol ?? 0;

    const depthA = rA + cA;
    const depthB = rB + cB;

    if (depthA !== depthB) {
      return depthA - depthB;
    }
    return rA - rB;
  });

  const activeSelected = plants.find(p => p.id === selectedPlantId);

  // Trigger tap animations and chat speech bubbles inside view mode
  const handleItemTapInView = (plant: ForestPlant, px: number, py: number) => {
    const animType = ['conifer', 'shrub', 'fern', 'flower'].includes(plant.type) ? 'wiggle' : 'jump';
    setPlayingAnimId(plant.id);
    setPlayingAnimType(animType as any);

    setTimeout(() => {
      setPlayingAnimId(null);
      setPlayingAnimType(null);
    }, 700);

    let msg = '';
    if (plant.type === 'fox') {
      msg = '🦊 *yips* Sleek Fox greets you happily!';
    } else if (plant.type === 'squirrel') {
      msg = '🐿️ *chitters* Collecting seeds for winter!';
    } else if (plant.type === 'raccoon') {
      msg = '🦝 Masked Raccoon wiggles his paws in joy!';
    } else if (plant.type === 'deer') {
      msg = `🦌 Majestic stag nods softly. Level ${Math.floor(xp / 100)}!`;
    } else {
      msg = `${plant.name} is looking very healthy!`;
    }

    setBubbleText(msg);
    setBubblePos({ x: px, y: py - 40 });
    setSelectedPlantId(plant.id);
  };

  // ADVANCE FLOOR ACTION: Elevate Stag to a new wilderness floor level!
  const handleAdvanceFloor = () => {
    if (playerEnergy < 50) {
      addToast('⚠️ You need at least 50 energy points to advance to the next wilderness floor level! Log reading to gain energy.');
      return;
    }

    // Deduct 50 energy and elevate floor
    const nextFloor = playerFloor + 1;
    const nextEnergy = playerEnergy - 50;

    // Award a randomized gift plant
    const possibleGifts = ['flower', 'fern', 'shrub', 'conifer'];
    const selectedGift = possibleGifts[Math.floor(Math.random() * possibleGifts.length)];
    
    // Find free grid placement range
    let targetRow = 1;
    let targetCol = 1;
    const size = ITEM_SIZES[selectedGift] || 1;
    let foundFree = false;

    for (let r = 0; r < 8 && !foundFree; r++) {
      for (let c = 0; c < 8 && !foundFree; c++) {
        if (!checkCollision({ row: r, col: c, size }, plants)) {
          targetRow = r;
          targetCol = c;
          foundFree = true;
        }
      }
    }

    const freePlant: ForestPlant = {
      id: `${selectedGift}_floor_${nextFloor}_${Date.now()}`,
      type: selectedGift as any,
      name: `Whispering ${selectedGift.charAt(0).toUpperCase() + selectedGift.slice(1)}`,
      x: 50,
      y: 50,
      purity: 1.0,
      gridRow: targetRow,
      gridCol: targetCol,
      flipX: false
    };

    setPlants([...plants, freePlant]);
    setProfile({
      ...profile,
      xp: profile.xp + 500,
      seeds: profile.seeds + 150,
      ...({
        currentFloor: nextFloor,
        energy: nextEnergy
      } as any)
    });

    addToast(`🚀 Success! Swirled high to Floor ${nextFloor}! Received: ${freePlant.name} (+500 XP, +150 Seeds)`);
    addFloatPopup('🌲 LEVEL UP!', 200, 115);
  };

  // Log reading progress verify using AI Gemini vision server API
  const handleVerifyReadingProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textSummary || textSummary.trim().length < 15) {
      setAiError('Please provide a slightly more descriptive, 2-sentence summary first!');
      return;
    }

    setAiVerifying(true);
    setAiError(null);
    setAiVerifiedPayload(null);
    setSelectedAnswerIndex(null);
    setQuizSubmitted(false);

    try {
      const pageDiff = currentReadPage - lastReadPage;
      if (pageDiff <= 0) {
        throw new Error('Estimated current page must be ahead of your last registered page number!');
      }

      // We'll prepare body
      const payload: any = {
        mode: 'summary',
        bookTitle: bookTitle,
        lastPage: lastReadPage,
        currentPage: currentReadPage,
        summary: textSummary
      };

      const res = await fetch('/api/verify-page', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Server processing error during verify.');
      }

      const data = await res.json();
      
      if (data.approved) {
        // Persist default book title and page
        localStorage.setItem('brainwork_last_book_title', bookTitle);
        localStorage.setItem('brainwork_last_book_page', String(currentReadPage));

        const awardEnergy = pageDiff * 5;
        const awardSeeds = pageDiff * 5;      // 5 seeds per page as requested
        const awardStamina = pageDiff * 10;   // 10 stamina per page as requested

        setProfile({
          ...profile,
          xp: profile.xp + (pageDiff * 25),
          seeds: profile.seeds + awardSeeds,
          battleStamina: (profile.battleStamina ?? 100) + awardStamina,
          totalPagesRead: (profile.totalPagesRead ?? 0) + pageDiff,
          ...({
            energy: playerEnergy + awardEnergy
          } as any)
        });

        if (tasks && setTasks) {
          const updatedTasks = tasks.map(t => {
            if (t.id === 1 || t.id === 2 || t.id === 3) {
              return { ...t, status: 'completed' as const };
            }
            return t;
          });
          setTasks(updatedTasks);
        }

        // Toast notifications for seeds or stamina/energy reception removed as requested
        addToast('📖 Study session logged and verified successfully! Quest rewards unlocked.');
        setLastReadPage(currentReadPage);
        setTextSummary('');
        setShowReadingModal(false);
        addFloatPopup(`+${awardEnergy} Energy ⚡`, 200, 100);
      } else {
        setAiError(data.feedback || 'Coherency check failed. Please write a fuller, more readable descriptive summary.');
      }

    } catch (err: any) {
      console.error(err);
      setAiError(err.message || 'An unexpected error occurred during AI reading analysis.');
    } finally {
      setAiVerifying(false);
    }
  };

  // Solve the Pop-quiz to claim vision progress rewards!
  const handleSubmitQuiz = () => {
    if (selectedAnswerIndex === null || !aiVerifiedPayload?.quiz) return;

    setQuizSubmitted(true);
    const correctIdx = aiVerifiedPayload.quiz.correctIndex;
    const isCorrect = selectedAnswerIndex === correctIdx;
    setIsQuizCorrect(isCorrect);

    if (isCorrect) {
      const pageDiff = currentReadPage - lastReadPage;
      const awardEnergy = pageDiff * 5;
      const awardSeeds = pageDiff * 5;

      setProfile({
        ...profile,
        xp: profile.xp + (pageDiff * 35), // vision gets higher bonus
        seeds: profile.seeds + awardSeeds,
        ...({
          energy: playerEnergy + awardEnergy
        } as any)
      });

      addToast(`🎉 Pop quiz correct! Awarded +${awardEnergy} Energy & +${awardSeeds} Gold seeds!`);
      setLastReadPage(currentReadPage);
      addFloatPopup(`+${awardEnergy} Energy ⚡`, 200, 100);
      
      setTimeout(() => {
        setShowReadingModal(false);
        setAiVerifiedPayload(null);
      }, 3500);

    } else {
      addToast('❌ Opps, incorrect answer! Re-read the snippet or verify your book page snapshot and try again.');
    }
  };

  return (
    <div className="flex flex-col gap-5 pt-2 pb-10">
      
      {/* ⚡ HORIZONTAL ENERGY STATUS & FLOOR ELEVATION PANEL */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50/60 border border-orange-100 shadow-sm flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-orange-100 text-orange-600">
              <Compass className="w-5 h-5" />
            </span>
            <div className="flex flex-col">
              <span className="font-display text-sm font-bold text-slate-800 tracking-tight uppercase">Clearing Clearing Floor {playerFloor}</span>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Low-poly Wilderness Grid</span>
            </div>
          </div>

          <div className="flex items-center gap-1 text-[11px] font-bold bg-white/80 py-1 px-2.5 rounded-full border border-orange-100 text-orange-700">
            <Zap className="w-3.5 h-3.5 fill-amber-500 text-amber-500 animate-pulse" />
            <span>{playerEnergy} Energy Points</span>
          </div>
        </div>

        {/* Energy bar scale representing Floor elevate bounds */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-[11px] font-bold text-slate-500">
            <span>Elevation Quest:</span>
            <span>{Math.min(50, playerEnergy)} / 50 EP</span>
          </div>
          <div className="w-full h-3 bg-indigo-100/50 rounded-full overflow-hidden border border-orange-100/30">
            <div 
              className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, (playerEnergy / 50) * 100)}%` }}
            />
          </div>
        </div>

        <div className="flex justify-between items-center gap-3 pt-1">
          <p className="text-[10px] text-slate-400 leading-tight max-w-[220px]">
             Gain 5 Energy per book page read! Reach <strong>50 Energy</strong> to elevate to Floor {playerFloor + 1} and get a legendary botanical seed!
          </p>

          <button
            onClick={playerEnergy >= 50 ? handleAdvanceFloor : () => setShowReadingModal(true)}
            className={`flex items-center gap-1.5 py-1.5 px-3.5 rounded-xl text-xs font-bold shrink-0 transition-all active-press ${
              playerEnergy >= 50
                ? 'bg-orange-600 hover:bg-orange-700 text-white shadow-md shadow-orange-200 animate-bounce'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
            }`}
          >
            {playerEnergy >= 50 ? (
              <>
                <Award className="w-4 h-4 text-amber-200 fill-amber-200" />
                <span>Elevate Floor</span>
              </>
            ) : (
              <>
                <BookOpen className="w-4 h-4 text-orange-200" />
                <span>Log Reading</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex justify-between items-start">
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-2xl font-bold text-indigo-700">Botanical Forest</h2>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
              isEditMode ? 'bg-amber-100 text-amber-700 animate-pulse' : 'bg-green-100 text-green-700'
            }`}>
              {isEditMode ? '🛠️ EDITING' : '👁️ VIEWING'}
            </span>
          </div>
          <p className="text-slate-500 text-xs font-body">Tap empty tiles below to walk companion stag. Tap species to cuddle or harvest berries!</p>
        </div>

        {/* Floating Toggle button between View & Layout Design Mode */}
        <button
          onClick={() => {
            if (isPlantActive) {
              addToast(`⚠️ Cleansing needed! Defeat the active ${boss?.name || 'plant'} boss in the Arena to unlock landscaping.`);
              return;
            }
            setIsEditMode(!isEditMode);
            setSelectedPlantId(null);
            setPlantingType(null);
            setMovingPlantId(null);
            addToast(isEditMode ? '👁️ Switched to clean View Mode.' : '🛠️ Isometric Edit Mode: Rearrange your botanical tiles.');
          }}
          className={`flex items-center gap-1.5 py-1.5 px-3 rounded-full text-xs font-bold shadow-sm transition-all active-press border ${
            isEditMode 
              ? 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700' 
              : 'bg-[#FFFDF9] text-slate-700 border-indigo-150 hover:border-indigo-400'
          }`}
        >
          {isEditMode ? <Check className="w-3.5 h-3.5" /> : <Grid className="w-3.5 h-3.5" />}
          <span>{isEditMode ? 'Exit Layout' : 'Rearrange'}</span>
        </button>
      </div>

      {isPlantActive && (
        <div className="p-4 rounded-xl bg-slate-100 border border-slate-350 text-slate-900 flex flex-col gap-1.5 shadow-sm animate-fade-in my-2">
          <div className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wide text-slate-800">
            <span className="p-1 rounded bg-slate-200 text-slate-750">⚠️ GLOOM INFESTATION</span>
            <span>Active Invasive Species Detected</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-normal font-body">
            The <strong>{boss?.name || 'Invasive Plant'}</strong> has choked your clearing with aggressive weeds, turning the forest <strong>Black & White (Grayscale)</strong>. Forest re-layout/landscaping is locked! Defeat it in the **Arena** to restore full color and design controls.
          </p>
        </div>
      )}

      {isEditMode && (
        <div className="p-3 bg-amber-50/75 border border-amber-100 text-amber-800 rounded-xl font-display text-xs font-semibold flex items-center gap-2 animate-fade-in">
          <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>
            {plantingType 
              ? `🎯 Select any highlighted green tile on the grid below to place the ${ITEM_SPECS[plantingType].name}.`
              : movingPlantId
                ? `🔄 Move: Tap any empty tile to slide your selected species there, or click Rotate button.`
                : '💡 Click any plant/wildlife on the clearing to pick it up, rotate, or prune it.'}
          </span>
        </div>
      )}

      {/* Low-Poly Forest Grid Clearing Visual */}
      <div className={`relative border border-indigo-110 rounded-2xl overflow-hidden shadow-md bg-white select-none transition-all duration-700 ${
        isPlantActive ? 'grayscale saturate-0' : ''
      }`}>
        <svg 
          viewBox="0 0 400 230" 
          className="w-full h-auto cursor-crosshair select-none block"
          onClick={handleCanvasClick}
          onMouseMove={handleCanvasMouseMove}
          onMouseLeave={() => setHoveredTile(null)}
        >
          <defs>
            <linearGradient id="sunbeamGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#fef08a" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
            </linearGradient>
            
            <filter id="softShadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="2.5" stdDeviation="1.8" floodColor="#3F2D1C" floodOpacity="0.18"/>
            </filter>
          </defs>

          {/* Animated Forest Background Painting */}
          <g className="animate-drift origin-center">
            <image
              href={forestBackgroundUrl}
              x="0"
              y="0"
              width="400"
              height="230"
              preserveAspectRatio="xMidYMid slice"
            />
          </g>

          {/* Drifting Ambient Warm Light Sunbeams */}
          <g className="animate-sunbeams pointer-events-none" opacity="0.8">
            <polygon points="0,0 90,0 200,230 60,230" fill="url(#sunbeamGradient)" />
            <polygon points="140,0 230,0 340,230 200,230" fill="url(#sunbeamGradient)" />
          </g>

          {/* Floating light particles */}
          <circle cx="50" cy="180" r="1.5" fill="#fef08a" className="animate-float-particle-1" />
          <circle cx="120" cy="140" r="2" fill="#fff" className="animate-float-particle-2" />
          <circle cx="280" cy="190" r="1.8" fill="#fef08a" className="animate-float-particle-3" />
          <circle cx="340" cy="160" r="1.4" fill="#fff" className="animate-float-particle-1" />

          {/* ISOMETRIC GRID DRAW LAYER (Illuminated in Edit mode or hovering) */}
          {(isEditMode || hoveredTile) && (
            <g opacity={isEditMode ? 0.85 : 0.3} className="pointer-events-none">
              {(() => {
                const elements = [];
                // Active candidate footprint size
                const activeSize = plantingType 
                  ? (ITEM_SIZES[plantingType] || 1) 
                  : movingPlantId 
                    ? (ITEM_SIZES[plants.find(p => p.id === movingPlantId)?.type || ''] || 1)
                    : isEditMode ? 1 : 2; // view mode walks target size 2

                for (let r = 0; r < 8; r++) {
                  for (let c = 0; c < 8; c++) {
                    const pos = getIsometricPos(r, c);
                    
                    let isInFootprint = false;
                    let isFootprintValid = true;

                    if (hoveredTile) {
                      const inRowRange = r >= hoveredTile.row && r < hoveredTile.row + activeSize;
                      const inColRange = c >= hoveredTile.col && c < hoveredTile.col + activeSize;
                      if (inRowRange && inColRange) {
                        isInFootprint = true;
                        
                        const outOfBounds = hoveredTile.row + activeSize > 8 || hoveredTile.col + activeSize > 8;
                        const collides = checkCollision(
                          { row: hoveredTile.row, col: hoveredTile.col, size: activeSize, id: movingPlantId || undefined },
                          plants
                        );
                        isFootprintValid = !outOfBounds && !collides;
                      }
                    }

                    let fill = 'none';
                    let stroke = '#FFFDF9';
                    let strokeWidth = 0.5;
                    let strokeOpacity = 0.3;

                    if (isInFootprint) {
                      fill = isFootprintValid ? 'rgba(34, 197, 94, 0.4)' : 'rgba(239, 68, 68, 0.4)';
                      stroke = isFootprintValid ? '#22c55e' : '#ef4444';
                      strokeWidth = 1.2;
                      strokeOpacity = 0.85;
                    }

                    elements.push(
                      <polygon
                        key={`grid_${r}_${c}`}
                        points={`${pos.x},${pos.y - 9.5} ${pos.x + 19},${pos.y} ${pos.x},${pos.y + 9.5} ${pos.x - 19},${pos.y}`}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        strokeOpacity={strokeOpacity}
                      />
                    );
                  }
                }
                return elements;
              })()}
            </g>
          )}

          {/* DEPTH-SORTED RENDER PLACEMENT LOOP (flawless overlapping perspective) */}
          {sortedPlants.map((plant) => {
            const size = ITEM_SIZES[plant.type] || 1;
            const row = plant.gridRow ?? 0;
            const col = plant.gridCol ?? 0;
            const { px, py } = getItemPosition(row, col, size);
            
            const spec = ITEM_SPECS[plant.type] || { width: 32, height: 32 };
            const isSelected = selectedPlantId === plant.id;
            const isMoving = movingPlantId === plant.id;
            const isPlayingAnim = playingAnimId === plant.id;

            const finalImgUrl = plant.type === 'deer' ? deerImgUrl : PLANT_IMAGES[plant.type];

            // Determine appropriate custom animation styles
            let animClass = '';
            if (isMoving) {
              animClass = 'animate-bounce opacity-85';
            } else if (isPlayingAnim && playingAnimType === 'jump') {
              animClass = 'animate-happy-jump';
            } else if (isPlayingAnim && playingAnimType === 'wiggle') {
              animClass = 'animate-wiggle';
            } else if (plant.id === 'guardian_deer' && isWalking) {
              animClass = 'animate-walking-bounce';
            } else if (['conifer', 'shrub'].includes(plant.type)) {
              animClass = 'animate-wind-sway';
            } else if (['fox', 'squirrel', 'raccoon'].includes(plant.type)) {
              animClass = 'animate-grazing';
            }

            return (
              <g
                key={plant.id}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isEditMode) {
                    if (movingPlantId === plant.id) {
                      setMovingPlantId(null);
                    } else {
                      setSelectedPlantId(plant.id);
                      setMovingPlantId(plant.id);
                      setPlantingType(null);
                      addToast(`🔄 Grabbed ${plant.name}. Click vacant tiles to move or rotate menu.`);
                    }
                  } else {
                    // Harvest handle inside generic canvas clicks
                    if (plant.type === 'shrub') {
                      addFloatPopup('+1 Berry 🍒', px, py - 30);
                      const updatedBerries = berriesCollected + 1;
                      setProfile({
                        ...profile,
                        xp: profile.xp + 10,
                        seeds: profile.seeds + 5,
                        ...({ berriesCount: updatedBerries } as any)
                      });
                      addToast('🍒 Cozy Harvest: Gathered sweet autumn berries! (+10 XP)');
                      setPlayingAnimId(plant.id);
                      setPlayingAnimType('wiggle');
                      setTimeout(() => {
                        setPlayingAnimId(null);
                        setPlayingAnimType(null);
                      }, 600);
                    } else {
                      handleItemTapInView(plant, px, py);
                    }
                  }
                }}
              >
                {(isSelected || isMoving) && (
                  <ellipse
                    cx={px}
                    cy={py}
                    rx={7 * size + 4}
                    ry={3.5 * size + 1.8}
                    fill="none"
                    stroke={isMoving ? '#EAB308' : '#C4642C'}
                    strokeWidth="1.5"
                    strokeDasharray="4,2"
                    opacity={0.9}
                  />
                )}

                {/* Soft shadow depth scales */}
                <ellipse
                  cx={px}
                  cy={py + 1}
                  rx={6 * size}
                  ry={3 * size}
                  fill="#2C1F1F"
                  fillOpacity={0.15}
                  className="pointer-events-none"
                />

                {/* Actual low poly sprite */}
                <g 
                  className={`origin-bottom transition-all ${animClass}`}
                  style={{
                    transform: plant.flipX ? 'scaleX(-1)' : 'none',
                    transformOrigin: `${px}px ${py}px`
                  }}
                >
                  <image
                    href={finalImgUrl}
                    x={px - spec.width / 2}
                    y={py - spec.height + 4}
                    width={spec.width}
                    height={spec.height}
                    filter="url(#softShadow)"
                    referrerPolicy="no-referrer"
                  />
                </g>

                {/* Floating tags */}
                {isMoving && (
                  <g transform={`translate(${px}, ${py - spec.height - 10})`} className="pointer-events-none">
                    <rect x="-30" y="-8" width="60" height="12" rx="3" fill="#EAB308" opacity={0.95} />
                    <text x="0" y="0.5" fill="#3D2E14" fontSize="6.5" fontWeight="bold" textAnchor="middle" fontFamily="Space Grotesk">
                      MOVING
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* SVG Floaters Rising effect overlay rendering */}
          {activePops.map((pop) => (
            <g key={pop.id} transform={`translate(${pop.x}, ${pop.y})`} className="pointer-events-none animate-float-rise">
              <rect x="-35" y="-12" width="70" height="16" rx="5" fill="#4E412F" stroke="#FFFDF9" strokeWidth="1" />
              <text x="0" y="-1" fill="#EBDDC2" fontSize="7.5" fontWeight="bolder" textAnchor="middle" fontFamily="Space Grotesk">
                {pop.text}
              </text>
            </g>
          ))}

          {/* Floating Action Menu direct overlay inside SVG above selected item */}
          {isEditMode && selectedPlantId && (() => {
            const plant = plants.find(p => p.id === selectedPlantId);
            if (!plant) return null;
            const size = ITEM_SIZES[plant.type] || 1;
            const { px, py } = getItemPosition(plant.gridRow ?? 0, plant.gridCol ?? 0, size);
            const spec = ITEM_SPECS[plant.type] || { height: 32 };
            return (
              <g transform={`translate(${px}, ${py - spec.height - 18})`} className="animate-fade-in z-50">
                <rect x="-44" y="-12" width="88" height="20" rx="6" fill="#4E412F" stroke="#FAF5EE" strokeWidth="1" filter="drop-shadow(0px 3px 6px rgba(0,0,0,0.18))" />
                
                <g 
                  className="cursor-pointer hover:opacity-80" 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRotatePlant(plant.id);
                  }}
                >
                  <circle cx="-22" cy="-2" r="7" fill="#E6915B" />
                  <text x="-22" y="0.5" fill="#FAF6EE" fontSize="7.5" fontWeight="bold" textAnchor="middle">↻</text>
                </g>

                <text x="0" y="-2" fill="#FAF5EE" fontSize="7" fontWeight="bold" textAnchor="middle" fontFamily="Space Grotesk">
                  {plant.type === 'deer' ? 'HERO' : 'EDIT'}
                </text>
                <text x="0" y="5" fill="#BDA981" fontSize="5.5" fontWeight="600" textAnchor="middle" fontFamily="Space Grotesk">
                  ({size}x{size})
                </text>

                {plant.id !== 'guardian_deer' ? (
                  <g 
                    className="cursor-pointer hover:opacity-80" 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeletePlant(plant.id, plant.name);
                    }}
                  >
                    <circle cx="22" cy="-2" r="7" fill="#C4642C" />
                    <text x="22" y="0.5" fill="#FAF6EE" fontSize="5.5" fontWeight="bold" textAnchor="middle">🗑️</text>
                  </g>
                ) : (
                  <g className="opacity-40">
                    <circle cx="22" cy="-2" r="7" fill="#78716c" />
                    <text x="22" y="0.5" fill="#FAF6EE" fontSize="5.5" fontWeight="bold" textAnchor="middle">🔒</text>
                  </g>
                )}
              </g>
            );
          })()}

          {/* Ambient speech bubble above animals when tapped */}
          {bubbleText && bubblePos && (
            <g transform={`translate(${bubblePos.x}, ${bubblePos.y})`} className="animate-bounce">
              <rect x="-90" y="-18" width="180" height="26" rx="8" fill="#FFFDF9" stroke="#4A3C31" strokeWidth="1.2" filter="drop-shadow(0px 3px 6px rgba(0,0,0,0.12))" />
              <polygon points="0,8 -6,0 6,0" fill="#FFFDF9" stroke="#4A3C31" strokeWidth="1.2" />
              <polygon points="0,6 -6,0 6,0" fill="#FFFDF9" stroke="none" />
              <text x="0" y="-1.5" fill="#3C2F2F" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="Space Grotesk">
                {bubbleText}
              </text>
            </g>
          )}
        </svg>

        {/* Live Forest Badge overlay (enhanced look) */}
        <div className="absolute top-3 left-3 bg-[#3C2F2F]/90 backdrop-blur-md text-[#FFFDF9] py-1 px-3 rounded-lg text-[9px] font-bold select-none uppercase tracking-wider border border-[#FFFDF9]/10 shadow-sm flex items-center gap-1">
          <Layers className="w-3 h-3 text-orange-400" />
          <span>CLEARING: FLOOR {playerFloor}</span>
        </div>

        <div className="absolute top-3 right-3 bg-indigo-50/95 backdrop-blur-md text-slate-700 border border-indigo-150 py-1 px-2.5 rounded-lg text-[9px] font-bold select-none uppercase tracking-wider shadow-sm flex items-center gap-1">
          <Flame className="w-3 h-3 text-orange-500 fill-orange-500" />
          <span>{deerLabel} STAG</span>
        </div>

        {/* Berries display indicator */}
        <div className="absolute bottom-3 left-3 bg-amber-50/95 backdrop-blur-md text-slate-800 border border-amber-200 py-1 px-2.5 rounded-lg text-[9px] font-semibold uppercase tracking-wider shadow-sm select-none flex items-center gap-1">
          <span>🍒 Berries: {berriesCollected}</span>
        </div>
      </div>

      {/* INDIVIDUAL FOCUS METRICS / SPECIES DETAILED INSIGHT CARD */}
      {!isEditMode && activeSelected && (
        <div className="p-4 rounded-2xl border border-indigo-100 bg-[#FFFDF9] shadow-sm animate-fade-in flex flex-col gap-3">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-150 flex items-center justify-center overflow-hidden p-1.5 flex-shrink-0">
                <img 
                  src={activeSelected.type === 'deer' ? deerImgUrl : PLANT_IMAGES[activeSelected.type]} 
                  alt={activeSelected.name} 
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="flex flex-col">
                <h3 className="font-display text-base font-bold text-slate-800 leading-tight">{activeSelected.name}</h3>
                <span className="text-xs text-indigo-500 font-semibold uppercase tracking-wider">{activeSelected.type} Specimen</span>
              </div>
            </div>

            {activeSelected.id !== 'guardian_deer' && (
              <button
                onClick={() => handleDeletePlant(activeSelected.id, activeSelected.name)}
                className="p-1 px-2.5 bg-red-50 hover:bg-red-100/80 text-red-600 rounded-full text-[10px] font-bold flex items-center gap-1 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Prune Species</span>
              </button>
            )}
          </div>
          
          <div className="flex flex-col gap-1.5 bg-slate-50 p-3 rounded-xl border border-indigo-50">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">Clearance Purity / Maturity Level:</span>
              <span className="font-bold text-slate-800">{Math.round(activeSelected.purity * 100)}%</span>
            </div>
            <div className="w-full h-2.5 bg-indigo-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${activeSelected.purity * 100}%` }}
              />
            </div>
            
            <div className="mt-2.5 flex justify-between items-center leading-none">
              <p className="text-[10px] text-slate-400">💧 Perform actual study quests to boost your forest growth automatically.</p>
              
              {activeSelected.purity < 1.0 && (
                <button
                  onClick={() => handleNourishPlant(activeSelected.id, activeSelected.name)}
                  className="flex items-center gap-1 py-1 px-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded-lg tracking-wide shadow-xs active-press leading-none"
                >
                  <Droplet className="w-3 h-3 text-cyan-200 fill-cyan-200" />
                  <span>Nourish Specimen</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* READING QUEST VERIFICATION MODAL OVERLAY */}
      {showReadingModal && (
        <div className="fixed inset-0 bg-[#302424]/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in text-slate-800">
          <div className="bg-[#FFFDF9] border border-indigo-100 rounded-3xl w-full max-w-sm max-h-[85vh] overflow-y-auto flex flex-col p-6 shadow-2xl relative">
            <button 
              onClick={() => {
                setShowReadingModal(false);
                setAiError(null);
                setAiVerifiedPayload(null);
              }} 
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 active-press p-1 z-10"
              id="close-reading-modal"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="flex items-center gap-2 mb-4">
              <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <BookOpen className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-800 tracking-tight leading-tight">Reading Quest Progress</h3>
                <p className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider">Manual Logging with AI Verification</p>
              </div>
            </div>

            <div className="text-xs text-slate-500 mb-4 bg-indigo-50/40 p-2.5 rounded-xl border border-indigo-100/50 leading-relaxed">
              Every page logged awards you <span className="font-bold text-amber-600">5 Seeds</span> and <span className="font-bold text-indigo-600">10 Battle Stamina</span>. Your logged book information will be saved.
            </div>

            <form onSubmit={handleVerifyReadingProgress} className="flex flex-col gap-3.5 pb-6">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Book Title</label>
                <input
                  type="text"
                  required
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  className="w-full p-2.5 text-xs border border-indigo-100 rounded-xl bg-white focus:outline-none focus:border-indigo-500 font-semibold"
                  placeholder="e.g. The Hobbit"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Last Read Page</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={lastReadPage}
                    onChange={(e) => setLastReadPage(Number(e.target.value))}
                    className="w-full p-2.5 text-xs border border-indigo-100 rounded-xl bg-slate-50 text-slate-500 cursor-not-allowed font-bold"
                    readOnly
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest text-[#C4642C]">New Page Completed</label>
                  <input
                    type="number"
                    required
                    min={lastReadPage + 1}
                    value={currentReadPage}
                    onChange={(e) => setCurrentReadPage(Number(e.target.value))}
                    className="w-full p-2.5 text-xs border border-[#C4642C]/40 rounded-xl bg-white focus:outline-none focus:border-orange-500 font-bold text-orange-700"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Your Reading Progress Summary (min. 15 chars)</label>
                <textarea
                  required
                  placeholder="Summarize what you read on these pages. e.g. Bilbo Baggins finds a golden ring in Gollum's dark cave and slips it into his pocket..."
                  rows={4}
                  value={textSummary}
                  onChange={(e) => setTextSummary(e.target.value)}
                  className="w-full p-2.5 text-xs border border-indigo-100 rounded-xl bg-white focus:outline-none focus:border-indigo-500 font-body placeholder:text-slate-350 leading-relaxed font-semibold"
                />
              </div>

              {/* Pre-made testing mocks carousel */}
              <div className="flex flex-col gap-1.5 bg-[#FAF6EE] p-2.5 rounded-xl border border-indigo-150">
                <span className="text-[9px] font-bold text-indigo-600 uppercase tracking-wider">⚡ Quick Test: Preloaded Samples</span>
                <div className="flex flex-col gap-1">
                  {MOCK_SAMPLES.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setBookTitle(sample.title);
                        setLastReadPage(sample.lastPg);
                        setCurrentReadPage(sample.currPg);
                        setTextSummary(sample.text);
                        addToast(`📖 Preloaded template: "${sample.title}" pages completed!`);
                      }}
                      className="text-left p-1.5 text-[9.5px] bg-white hover:bg-indigo-50 rounded-lg border border-indigo-100 flex flex-col leading-tight"
                    >
                      <span className="font-bold text-[#4E412F]">{sample.title}</span>
                      <span className="text-slate-455 truncate text-[8.5px] italic">"{sample.preview}"</span>
                    </button>
                  ))}
                </div>
              </div>

              {aiError && (
                <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-[10px] font-bold flex items-center gap-1.5 border border-red-100 leading-tight animate-fade-in">
                  <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{aiError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={aiVerifying}
                className={`w-full py-2.5 rounded-xl font-display text-xs font-bold shadow-sm transition-all text-white shrink-0 flex items-center justify-center gap-1.5 ${
                  aiVerifying ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 active-press'
                }`}
                id="submit-reading-quest"
              >
                {aiVerifying ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>AI Verifying Coherency Check...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Submit & Claim Rewards</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* PLANTATION DRAWER / GRID BUILDING SANDBOX */}
      <div className="p-5 rounded-2xl border border-indigo-100 bg-[#FFFDF9] shadow-sm flex flex-col gap-3">
        <h3 className="font-display text-base font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <Sprout className="w-5 h-5 text-indigo-500" />
          <span>Placeable Clearing Sandbox</span>
        </h3>

        {!isEditMode ? (
          <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100/50 flex items-center gap-2 text-xs text-indigo-700 font-medium">
            <Eye className="w-4 h-4 flex-shrink-0 text-indigo-400" />
            <span>Click the <strong>"Rearrange"</strong> button above to start planting seeds or wildlife of different sizes onto of the clearing grid!</span>
          </div>
        ) : placeableInventory.length === 0 ? (
          <div className="text-center py-6 px-4 bg-slate-50 border border-dashed border-indigo-100 rounded-xl">
            <Sparkles className="w-9 h-9 text-indigo-200 mx-auto mb-2" />
            <p className="font-body text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
              All bought species are happily placed! Visit the <span className="underline font-bold text-indigo-600">Shop tab</span> to purchase premium orchids, deciduous conifers, and companion fauna.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <p className="font-body text-xs text-slate-500">
              Pick an unlocked seed from your collection, then click empty green highlights on the isometric clearing above:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {placeableInventory.map(seed => {
                const spec = ITEM_SPECS[seed.id] || { size: 1 };
                const isSelected = plantingType === seed.id;
                const sizeLabel = `${spec.size}x${spec.size}`;

                return (
                  <button
                    key={seed.id}
                    onClick={() => {
                      setPlantingType(isSelected ? null : (seed.id as any));
                      setMovingPlantId(null);
                      addToast(isSelected ? 'Planted selection cleared.' : `🎯 Seeding active for ${seed.name}! Select a vacant grid space.`);
                    }}
                    className={`flex items-center justify-between p-3 border rounded-xl text-left transition-all active-press ${
                      isSelected
                        ? 'bg-amber-1 py-3 border-amber-500 ring-2 ring-amber-100 bg-amber-50/10'
                        : 'bg-white border-slate-200 hover:border-indigo-400 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className="w-6 h-6 flex items-center justify-center flex-shrink-0 overflow-hidden p-0.5">
                        <img 
                          src={PLANT_IMAGES[seed.id]} 
                          alt={seed.name} 
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-display text-xs font-bold truncate leading-tight">
                          {seed.name.split(' ')[0]}
                        </span>
                        <span className="text-[9.5px] text-amber-600 font-bold">Qty: {seed.count}</span>
                      </div>
                    </div>
                    
                    <span className="text-[9px] px-1.5 py-0.5 bg-indigo-50 text-indigo-500 rounded font-bold">
                      {sizeLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Existing elements details list */}
        {plants.length > 0 && (
          <div className="mt-4 pt-4 border-t border-indigo-150 flex flex-col gap-2">
            <h4 className="font-display text-xs font-bold text-slate-400 uppercase tracking-wider">
              Ecosystem Inventory ({plants.length})
            </h4>
            <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto pr-1">
              {plants.map(p => {
                const spec = ITEM_SPECS[p.type] || { size: 1 };
                const isCurSelected = selectedPlantId === p.id;
                return (
                  <div 
                    key={p.id}
                    className={`flex items-center gap-2 py-1 px-2.5 bg-[#FFFDF9] border rounded-xl text-xs transition-all ${
                      isCurSelected ? 'border-amber-400 bg-amber-50/20' : 'border-[#E6DFD3]'
                    }`}
                  >
                    <div className="w-4 h-4 overflow-hidden flex items-center justify-center flex-shrink-0">
                      <img 
                        src={p.type === 'deer' ? deerImgUrl : PLANT_IMAGES[p.type]} 
                        alt={p.name} 
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span 
                      onClick={() => {
                        setSelectedPlantId(p.id);
                        if (!isEditMode) {
                          const size = ITEM_SIZES[p.type] || 1;
                          const { px, py } = getItemPosition(p.gridRow ?? 0, p.gridCol ?? 0, size);
                          handleItemTapInView(p, px, py);
                        }
                      }}
                      className="font-bold text-slate-600 capitalize cursor-pointer hover:underline"
                    >
                      {p.name}
                    </span>
                    <span className="text-[8px] text-indigo-400 font-bold">({spec.size}x{spec.size})</span>
                    
                    {p.id !== 'guardian_deer' && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePlant(p.id, p.name);
                        }}
                        className="text-slate-400 hover:text-red-500 transition-colors p-0.5 rounded-full hover:bg-slate-100 ml-1"
                        title="Remove plant"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
