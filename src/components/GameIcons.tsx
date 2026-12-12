import React from 'react';
import { AnimalSpecies, ItemId, StructureType } from '../types/game';

export const ItemIcon: React.FC<{ id: ItemId; className?: string }> = ({ id, className = 'w-8 h-8' }) => {
  switch (id) {
    case 'wood':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M10 26 L30 12 C34 10 40 14 38 20 L18 36 C13 38 8 32 10 26 Z" fill="#A05A2C" stroke="#3E2009" strokeWidth="2.5" />
          <ellipse cx="14" cy="31" rx="6" ry="7" transform="rotate(-25 14 31)" fill="#E3AA6B" stroke="#3E2009" strokeWidth="2.2" />
          <circle cx="14" cy="31" r="2.2" fill="#9E5E2A" />
          <path d="M22 22 L31 16 M24 27 L34 20" stroke="#6E3B16" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'stone':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M9 32 L14 15 L29 11 L39 22 L36 35 L16 37 Z" fill="#8C939A" stroke="#2D3136" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M14 15 L25 22 L39 22" fill="none" stroke="#B4BCC4" strokeWidth="2" />
          <path d="M25 22 L21 36" fill="none" stroke="#5A6168" strokeWidth="2" />
        </svg>
      );
    case 'metal':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M9 33 L15 14 L30 12 L40 24 L35 36 L15 37 Z" fill="#5D6B7D" stroke="#1E252E" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="18,18 25,16 27,23 20,25" fill="#99B7D9" />
          <polygon points="29,24 35,23 34,30 28,31" fill="#A9C8EB" />
        </svg>
      );
    case 'plants':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 40 Q24 26 24 14" stroke="#2E7D32" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 28 Q10 24 10 14 Q20 14 24 28 Z" fill="#43A047" stroke="#1B4D1E" strokeWidth="2.2" />
          <path d="M24 24 Q38 20 38 10 Q28 10 24 24 Z" fill="#66BB6A" stroke="#1B4D1E" strokeWidth="2.2" />
          <path d="M24 18 Q18 8 24 6 Q30 8 24 18 Z" fill="#81C784" stroke="#1B4D1E" strokeWidth="2" />
        </svg>
      );
    case 'berries':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M14 16 Q24 8 34 16 Q26 22 14 16 Z" fill="#43A047" stroke="#1B4D1E" strokeWidth="2" />
          <circle cx="18" cy="28" r="7" fill="#E53935" stroke="#5F0B0B" strokeWidth="2.2" />
          <circle cx="30" cy="29" r="7" fill="#D32F2F" stroke="#5F0B0B" strokeWidth="2.2" />
          <circle cx="24" cy="21" r="7" fill="#EF5350" stroke="#5F0B0B" strokeWidth="2.2" />
          <circle cx="22" cy="19" r="2" fill="#FFCDD2" />
          <circle cx="16" cy="26" r="1.8" fill="#FFCDD2" />
        </svg>
      );
    case 'carrots':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M31 15 Q36 8 41 11 M31 15 Q39 14 40 19 M31 15 Q29 7 34 6" stroke="#2E7D32" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M31 15 C35 19 21 36 12 38 C10 38 10 35 12 31 C16 22 27 11 31 15 Z" fill="#FB8C00" stroke="#5E2E00" strokeWidth="2.4" />
          <path d="M24 20 L27 23 M19 26 L22 28" stroke="#A64B00" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'wheat':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M16 40 Q22 24 32 10" stroke="#8D6E1B" strokeWidth="3" strokeLinecap="round" fill="none" />
          <ellipse cx="22" cy="22" rx="4" ry="6" transform="rotate(-25 22 22)" fill="#F5B82E" stroke="#5E4000" strokeWidth="1.8" />
          <ellipse cx="29" cy="18" rx="4" ry="6" transform="rotate(20 29 18)" fill="#F5B82E" stroke="#5E4000" strokeWidth="1.8" />
          <ellipse cx="27" cy="13" rx="3.5" ry="5.5" transform="rotate(-20 27 13)" fill="#FFD54F" stroke="#5E4000" strokeWidth="1.8" />
          <ellipse cx="33" cy="11" rx="3.5" ry="5" transform="rotate(15 33 11)" fill="#FFD54F" stroke="#5E4000" strokeWidth="1.8" />
        </svg>
      );
    case 'stew':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M10 24 H38 C38 35 32 40 24 40 C16 40 10 35 10 24 Z" fill="#835425" stroke="#3E2009" strokeWidth="2.5" />
          <ellipse cx="24" cy="24" rx="14" ry="5" fill="#E65100" stroke="#3E2009" strokeWidth="2" />
          <circle cx="20" cy="24" r="2.5" fill="#FFCA28" />
          <circle cx="28" cy="23" r="2.2" fill="#66BB6A" />
          <path d="M18 14 Q20 10 18 7 M26 13 Q28 9 26 6" stroke="#FFE0B2" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'egg':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 9 C32 9 36 22 36 30 C36 37 31 41 24 41 C17 41 12 37 12 30 C12 22 16 9 24 9 Z" fill="#FFF8E7" stroke="#5E452A" strokeWidth="2.5" />
          <ellipse cx="20" cy="20" rx="3" ry="5" transform="rotate(-15 20 20)" fill="#FFFFFF" />
        </svg>
      );
    case 'wool':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="20" cy="22" r="9" fill="#FFFDF8" stroke="#5E4D3B" strokeWidth="2.2" />
          <circle cx="30" cy="24" r="9" fill="#FFF8EC" stroke="#5E4D3B" strokeWidth="2.2" />
          <circle cx="24" cy="30" r="9" fill="#FFFDF8" stroke="#5E4D3B" strokeWidth="2.2" />
          <circle cx="24" cy="20" r="7" fill="#FFFFFF" />
        </svg>
      );
    case 'carrot_seed':
    case 'berry_seed':
    case 'wheat_seed':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="13" y="10" width="22" height="28" rx="4" fill="#E6C99E" stroke="#4C2700" strokeWidth="2.4" />
          <circle cx="24" cy="24" r="6" fill={id === 'carrot_seed' ? '#FB8C00' : id === 'berry_seed' ? '#E53935' : '#F5B82E'} stroke="#4C2700" strokeWidth="1.8" />
        </svg>
      );
    case 'wood_axe':
    case 'stone_axe':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 38 L34 14" stroke="#8C4A1D" strokeWidth="5" strokeLinecap="round" />
          <path d="M12 38 L34 14" stroke="#4C2700" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M23 11 C31 8 38 14 37 25 L26 21 Z" fill={id === 'stone_axe' ? '#90A4AE' : '#CFD8DC'} stroke="#263238" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case 'stone_pickaxe':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 38 L34 16" stroke="#8C4A1D" strokeWidth="5" strokeLinecap="round" />
          <path d="M16 11 Q30 9 39 24 L32 23 Q27 16 18 16 Z" fill="#90A4AE" stroke="#263238" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case 'wood_spear':
    case 'iron_spear':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M9 39 L33 15" stroke="#8C4A1D" strokeWidth="4.5" strokeLinecap="round" />
          <polygon points="30,12 41,7 36,18" fill={id === 'iron_spear' ? '#B0BEC5' : '#D7CCC8'} stroke="#263238" strokeWidth="2.3" strokeLinejoin="round" />
        </svg>
      );
    case 'watering_can':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="14" y="18" width="18" height="18" rx="3" fill="#42A5F5" stroke="#0D47A1" strokeWidth="2.4" />
          <path d="M32 28 L42 18" stroke="#42A5F5" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M14 20 C8 16 12 10 23 12 C28 12 30 15 28 18" fill="none" stroke="#0D47A1" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'torch':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M15 40 L25 22" stroke="#795548" strokeWidth="6" strokeLinecap="round" />
          <path d="M26 23 C20 18 22 9 29 7 C31 12 36 14 33 21 C31 24 28 24 26 23 Z" fill="#FF9800" stroke="#BF360C" strokeWidth="2" />
          <path d="M27 21 C25 18 26 14 29 12 C31 15 31 19 27 21 Z" fill="#FFEB3B" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M18 14 C18 9 30 9 30 14" fill="none" stroke="#455A64" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="15" y="14" width="18" height="4" rx="2" fill="#455A64" stroke="#1C313A" strokeWidth="1.8" />
          <rect x="17" y="18" width="14" height="17" rx="3" fill="#FFF176" stroke="#37474F" strokeWidth="2.2" />
          <path d="M24 21 C27 25 27 30 24 32 C21 30 21 25 24 21 Z" fill="#FF6D00" />
          <rect x="14" y="35" width="20" height="5" rx="2" fill="#37474F" stroke="#1C313A" strokeWidth="1.8" />
        </svg>
      );
    case 'bandage':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="10" y="16" width="28" height="16" rx="7" transform="rotate(-25 24 24)" fill="#FFF8E7" stroke="#5E452A" strokeWidth="2.4" />
          <rect x="18" y="18" width="12" height="12" rx="2" transform="rotate(-25 24 24)" fill="#FFCDD2" stroke="#D32F2F" strokeWidth="1.5" />
          <path d="M24 20 V28 M20 24 H28" stroke="#D32F2F" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'obsidian':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 36 L18 12 L28 9 L37 22 L33 38 Z" fill="#2A1B3D" stroke="#0F0817" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="19,16 26,13 28,24 21,26" fill="#7C4DFF" />
          <polygon points="29,21 34,23 31,32 26,30" fill="#B388FF" />
        </svg>
      );
    case 'obsidian_spear':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M9 39 L33 15" stroke="#4A2714" strokeWidth="4.8" strokeLinecap="round" />
          <polygon points="29,12 42,6 36,19" fill="#651FFF" stroke="#1A0B2E" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="32,12 39,9 35,16" fill="#B388FF" />
        </svg>
      );
    case 'leather_vest':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M14 11 L20 11 L24 16 L28 11 L34 11 L39 20 L34 24 L34 38 L14 38 L14 24 L9 20 Z" fill="#9C5A25" stroke="#3E2009" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="14" y="27" width="20" height="4" fill="#607D8B" />
        </svg>
      );
    case 'coconut':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="25" r="13" fill="#6D4323" stroke="#361E0C" strokeWidth="2.4" />
          <path d="M18 16 Q24 12 30 16" fill="none" stroke="#9D683C" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="21" cy="21" r="2" fill="#3B200E" />
          <circle cx="27" cy="21" r="2" fill="#3B200E" />
          <circle cx="24" cy="25" r="2.1" fill="#3B200E" />
        </svg>
      );
    case 'tropical_fish':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 24 C17 14 31 14 37 24 C31 34 17 34 12 24 Z" fill="#29B6F6" stroke="#01579B" strokeWidth="2.3" />
          <polygon points="13,24 6,17 8,24 6,31" fill="#FFCA28" stroke="#01579B" strokeWidth="2" strokeLinejoin="round" />
          <path d="M22 17 Q24 24 22 31 M28 17 Q30 24 28 31" stroke="#FFEB3B" strokeWidth="2.2" fill="none" />
          <circle cx="32" cy="22" r="2" fill="#0B1F2E" />
        </svg>
      );
    case 'grilled_fish':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M11 25 C17 15 31 15 38 25 C31 35 17 35 11 25 Z" fill="#E68A3E" stroke="#4C2700" strokeWidth="2.3" />
          <polygon points="12,25 6,18 8,25 6,32" fill="#C46B26" stroke="#4C2700" strokeWidth="2" strokeLinejoin="round" />
          <path d="M19 20 L23 29 M25 19 L29 29 M31 21 L33 27" stroke="#5D2E0A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M19 11 Q21 7 19 4 M27 11 Q29 7 27 4" stroke="#FFE0B2" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'jade_shard':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <polygon points="24,6 37,18 33,39 15,39 11,18" fill="#10B981" stroke="#064E3B" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="24,10 31,19 24,35 17,19" fill="#6EE7B7" opacity="0.85" />
        </svg>
      );
    case 'steel_axe':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 38 L34 14" stroke="#6D3816" strokeWidth="5" strokeLinecap="round" />
          <path d="M21 10 C31 7 40 14 38 27 L25 22 Z" fill="#E2E8F0" stroke="#1E293B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M34 13 C37 17 37 22 36 25" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'obsidian_pickaxe':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 38 L34 16" stroke="#4A2714" strokeWidth="5" strokeLinecap="round" />
          <path d="M15 10 Q31 8 40 25 L32 23 Q27 16 17 16 Z" fill="#7C3AED" stroke="#1E0B36" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M21 13 Q29 13 34 20" stroke="#DDD6FE" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'explorer_cloak':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M17 11 L31 11 L39 38 L9 38 Z" fill="#2E7D32" stroke="#143D18" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M17 11 Q24 18 31 11" fill="#8D6E63" stroke="#3E2723" strokeWidth="2" />
          <circle cx="24" cy="18" r="2.6" fill="#F5B82E" stroke="#3E2723" strokeWidth="1.4" />
        </svg>
      );
    case 'obsidian_armor':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M13 10 L20 10 L24 16 L28 10 L35 10 L40 19 L35 24 L35 39 L13 39 L13 24 L8 19 Z" fill="#311B4F" stroke="#120721" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="24,19 29,25 24,33 19,25" fill="#10B981" stroke="#A7F3D0" strokeWidth="1.4" />
        </svg>
      );
    case 'boat_kit':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M8 29 Q24 39 40 29 L35 37 Q24 41 13 37 Z" fill="#A05A2C" stroke="#3E2009" strokeWidth="2.3" />
          <line x1="24" y1="30" x2="24" y2="10" stroke="#4C2700" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 11 L37 24 L24 24 Z" fill="#FFF8E1" stroke="#5E452A" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'hunter_bow':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M16 9 C32 14 32 34 16 39" fill="none" stroke="#8C4A1D" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="16" y1="9" x2="16" y2="39" stroke="#EFE6D5" strokeWidth="1.8" />
          <line x1="11" y1="24" x2="39" y2="24" stroke="#6D3816" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="35,19 43,24 35,29" fill="#B0BEC5" stroke="#263238" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'citadel_blade':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M10 38 L16 32" stroke="#4C1D95" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M12 28 L20 36" stroke="#F5B82E" strokeWidth="3.8" strokeLinecap="round" />
          <polygon points="17,31 35,8 40,13" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" strokeLinejoin="round" />
          <line x1="21" y1="27" x2="35" y2="13" stroke="#FDE047" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'citadel_armor':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 10 L19 10 L24 16 L29 10 L36 10 L41 20 L35 25 L35 39 L13 39 L13 25 L7 20 Z" fill="#7F1D1D" stroke="#F5B82E" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="24,18 29,25 24,33 19,25" fill="#F5B82E" stroke="#450A0A" strokeWidth="1.4" />
        </svg>
      );
  }
};

export const StructureIcon: React.FC<{ type: StructureType; className?: string }> = ({ type, className = 'w-8 h-8' }) => {
  switch (type) {
    case 'house':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="11" y="22" width="26" height="17" rx="2" fill="#E3B57E" stroke="#4C2700" strokeWidth="2.3" />
          <polygon points="7,24 24,9 41,24" fill="#D84315" stroke="#4C2700" strokeWidth="2.3" strokeLinejoin="round" />
          <rect x="20" y="28" width="8" height="11" rx="1" fill="#6D4C41" stroke="#3E2009" strokeWidth="1.8" />
        </svg>
      );
    case 'workshop':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="10" y="22" width="28" height="17" rx="2" fill="#90A4AE" stroke="#37474F" strokeWidth="2.3" />
          <polygon points="7,23 24,10 41,23" fill="#A05A2C" stroke="#4C2700" strokeWidth="2.3" strokeLinejoin="round" />
          <rect x="18" y="28" width="12" height="11" rx="5" fill="#FF6D00" stroke="#4C2700" strokeWidth="2" />
        </svg>
      );
    case 'storage':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="9" y="18" width="30" height="21" rx="3" fill="#BC7A3E" stroke="#4C2700" strokeWidth="2.4" />
          <line x1="9" y1="25" x2="39" y2="25" stroke="#4C2700" strokeWidth="2.2" />
          <rect x="21" y="22" width="6" height="6" rx="1" fill="#F5B82E" stroke="#4C2700" strokeWidth="1.8" />
        </svg>
      );
    case 'farm':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="16" width="32" height="22" rx="4" fill="#795548" stroke="#3E2723" strokeWidth="2.4" />
          <circle cx="17" cy="27" r="4" fill="#43A047" />
          <circle cx="24" cy="27" r="4" fill="#66BB6A" />
          <circle cx="31" cy="27" r="4" fill="#43A047" />
        </svg>
      );
    case 'wall':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M9 37 V16 L13 11 L17 16 V37 M17 37 V16 L21 11 L25 16 V37 M25 37 V16 L29 11 L33 16 V37 M33 37 V16 L37 11 L41 16 V37" fill="#A05A2C" stroke="#4C2700" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="8" y="25" width="34" height="5" fill="#7B431D" stroke="#4C2700" strokeWidth="1.8" />
        </svg>
      );
    case 'watchtower':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M16 40 L20 20 H28 L32 40" fill="none" stroke="#6D4C41" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="14" y="15" width="20" height="8" rx="2" fill="#BC7A3E" stroke="#4C2700" strokeWidth="2" />
          <polygon points="11,16 24,7 37,16" fill="#D84315" stroke="#4C2700" strokeWidth="2" />
        </svg>
      );
    case 'campfire':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="24" cy="35" rx="14" ry="5" fill="#78909C" stroke="#263238" strokeWidth="2" />
          <path d="M24 11 C31 18 33 27 24 31 C15 27 17 18 24 11 Z" fill="#FF7043" stroke="#BF360C" strokeWidth="2" />
          <path d="M24 18 C28 22 28 28 24 30 C20 28 20 22 24 18 Z" fill="#FFD54F" />
        </svg>
      );
    case 'well':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="24" cy="32" rx="14" ry="7" fill="#78909C" stroke="#263238" strokeWidth="2.2" />
          <ellipse cx="24" cy="31" rx="9" ry="4" fill="#29B6F6" stroke="#0277BD" strokeWidth="1.6" />
          <path d="M13 30 V16 M35 30 V16" stroke="#6D4C41" strokeWidth="3" strokeLinecap="round" />
          <polygon points="8,17 24,8 40,17" fill="#A05A2C" stroke="#4C2700" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case 'torch_post':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="21" y="21" width="6" height="20" rx="2" fill="#795548" stroke="#3E2723" strokeWidth="2" />
          <path d="M24 7 C30 13 30 20 24 23 C18 20 18 13 24 7 Z" fill="#FF9800" stroke="#BF360C" strokeWidth="2" />
          <path d="M24 12 C27 15 27 19 24 21 C21 19 21 15 24 12 Z" fill="#FFEB3B" />
        </svg>
      );
    case 'bridge':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="6" y="18" width="36" height="14" rx="2" fill="#A05A2C" stroke="#4C2700" strokeWidth="2.2" />
          <line x1="14" y1="18" x2="14" y2="32" stroke="#4C2700" strokeWidth="2" />
          <line x1="24" y1="18" x2="24" y2="32" stroke="#4C2700" strokeWidth="2" />
          <line x1="34" y1="18" x2="34" y2="32" stroke="#4C2700" strokeWidth="2" />
        </svg>
      );
    case 'arrow_tower':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M15 41 L19 19 H29 L33 41 Z" fill="#8C4A1D" stroke="#3E2009" strokeWidth="2.2" />
          <rect x="12" y="13" width="24" height="8" rx="2" fill="#78909C" stroke="#263238" strokeWidth="2" />
          <line x1="20" y1="12" x2="38" y2="12" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
          <polygon points="36,9 43,12 36,15" fill="#F5B82E" />
        </svg>
      );
  }
};

export const AnimalIcon: React.FC<{ species: AnimalSpecies; className?: string }> = ({ species, className = 'w-11 h-11' }) => {
  if (species === 'hen') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <ellipse cx="24" cy="29" rx="12" ry="10" fill="#FFFFFF" stroke="#4C2700" strokeWidth="2.3" />
        <circle cx="30" cy="18" r="7" fill="#FFFFFF" stroke="#4C2700" strokeWidth="2.3" />
        <path d="M27 11 Q30 7 33 11" fill="#E53935" stroke="#4C2700" strokeWidth="1.5" />
        <polygon points="36,18 41,20 36,22" fill="#FB8C00" stroke="#4C2700" strokeWidth="1.5" />
        <circle cx="32" cy="17" r="1.5" fill="#241910" />
      </svg>
    );
  }
  if (species === 'sheep') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <circle cx="19" cy="27" r="9" fill="#FFFDF8" stroke="#4C2700" strokeWidth="2.2" />
        <circle cx="29" cy="27" r="9" fill="#FFFDF8" stroke="#4C2700" strokeWidth="2.2" />
        <circle cx="24" cy="21" r="9" fill="#FFFFFF" stroke="#4C2700" strokeWidth="2.2" />
        <ellipse cx="34" cy="22" rx="6" ry="5" fill="#D7B290" stroke="#4C2700" strokeWidth="2.2" />
        <circle cx="36" cy="21" r="1.4" fill="#241910" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <ellipse cx="23" cy="30" rx="10" ry="8" fill="#B0BEC5" stroke="#37474F" strokeWidth="2.2" />
      <circle cx="31" cy="22" r="6" fill="#CFD8DC" stroke="#37474F" strokeWidth="2.2" />
      <ellipse cx="28" cy="12" rx="2.5" ry="6" fill="#CFD8DC" stroke="#37474F" strokeWidth="2" />
      <ellipse cx="33" cy="12" rx="2.5" ry="6" fill="#CFD8DC" stroke="#37474F" strokeWidth="2" />
      <circle cx="33" cy="21" r="1.4" fill="#241910" />
    </svg>
  );
};
