/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp, 
  where,
  getDocFromServer,
  doc,
  deleteDoc,
  updateDoc,
  limit,
  increment,
  setDoc,
  arrayUnion,
  arrayRemove,
  getDocs,
  count,
  getFirestore
} from 'firebase/firestore';
// import { ref, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged, User } from 'firebase/auth';
import { db, auth, signIn, logOut } from './firebase';
import firebaseConfig from '../firebase-applet-config.json';
import { Card, Review, Comment, OperationType, FirestoreErrorInfo } from './types';
import { 
  Plus, 
  MessageSquare, 
  Image as ImageIcon, 
  Send, 
  X, 
  ChevronRight, 
  ChevronLeft,
  Shield, 
  Zap, 
  Heart,
  Star,
  LogOut,
  LogIn,
  Loader2,
  Trash2,
  Edit,
  Play,
  Calendar,
  UploadCloud,
  Youtube,
  Link,
  Paperclip,
  CornerDownRight,
  Menu,
  AlertTriangle,
  Eye,
  EyeOff,
  BarChart3,
  MessageCircle,
  Twitter,
  Reply,
  Trophy,
  Search,
  AlertCircle,
  Sparkles,
  Info,
  Edit2,
  Save,
  TrendingUp,
  Copy,
  Check,
  Users,
  Award,
  Flame,
  Clock,
  Activity,
  FileText,
  PieChart,
  Globe,
  Layers,
  Repeat,
  Share2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

const TwitterEmbed = ({ id }: { id: string }) => {
  return (
    <a 
      href={`https://twitter.com/i/web/status/${id}`} 
      target="_blank" 
      rel="noopener noreferrer"
      className="flex items-center justify-center p-4 my-2 rounded-xl border border-blue-100 bg-blue-50 text-blue-500 font-bold hover:bg-blue-100 transition-colors w-full"
    >
      <svg className="w-5 h-5 mr-2 fill-current" viewBox="0 0 24 24">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.005 4.15H5.059z"/>
      </svg>
      X(트위터) 원본 링크로 이동
    </a>
  );
};

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type DialogState = {
  isOpen: boolean;
  type: 'alert' | 'confirm' | 'prompt';
  message: string;
  onConfirm?: (value?: string) => void;
  onCancel?: () => void;
};

let showDialogFn: (state: Omit<DialogState, 'isOpen'>) => void;

export const customAlert = (message: string) => {
  return new Promise<void>(resolve => {
    showDialogFn({ type: 'alert', message, onConfirm: () => resolve() });
  });
};

export const customConfirm = (message: string) => {
  return new Promise<boolean>(resolve => {
    showDialogFn({ 
      type: 'confirm', 
      message, 
      onConfirm: () => resolve(true),
      onCancel: () => resolve(false)
    });
  });
};

export const customPrompt = (message: string) => {
  return new Promise<string | null>(resolve => {
    showDialogFn({ 
      type: 'prompt', 
      message, 
      onConfirm: (val) => resolve(val || ''),
      onCancel: () => resolve(null)
    });
  });
};

export function CustomDialog() {
  const [state, setState] = useState<DialogState>({ isOpen: false, type: 'alert', message: '' });
  const [inputValue, setInputValue] = useState('');
  
  useEffect(() => {
    showDialogFn = (newState) => {
      setState({ ...newState, isOpen: true });
      setInputValue('');
    };
  }, []);

  if (!state.isOpen) return null;

  const handleConfirm = () => {
    if (state.onConfirm) state.onConfirm(state.type === 'prompt' ? inputValue : undefined);
    setState(prev => ({ ...prev, isOpen: false }));
  };

  const handleCancel = () => {
    if (state.onCancel) state.onCancel();
    setState(prev => ({ ...prev, isOpen: false }));
  };

  return (
    <div className="fixed inset-0 z-[999999] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl">
        <h3 className="text-lg font-bold text-gray-900 mb-2">러브앤딥스페이스 아카이브</h3>
        <p className="text-sm text-gray-600 mb-6 whitespace-pre-wrap">{state.message}</p>
        
        {state.type === 'prompt' && (
          <input 
            type="password" 
            autoComplete="new-password"
            autoFocus
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-6"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleConfirm(); }}
          />
        )}
        
        <div className="flex justify-end gap-2">
          {state.type !== 'alert' && (
            <button onClick={handleCancel} className="px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-xl">취소</button>
          )}
          <button onClick={handleConfirm} className="px-4 py-2 text-sm font-bold text-white bg-blue-500 hover:bg-blue-600 rounded-xl">확인</button>
        </div>
      </div>
    </div>
  );
}

const ADMIN_EMAIL = "ceunji1218@gmail.com";

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null, setError?: (msg: string) => void) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: errorMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email || undefined,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  
  if (setError) {
    if (errorMessage.includes('permission-denied') || errorMessage.includes('Missing or insufficient permissions')) {
      setError(`데이터를 불러오는 데 실패했습니다. (Firebase '승인된 도메인' 확인 필요)\n현재 도메인: ${window.location.hostname}\n상세 에러: ${errorMessage}`);
    } else if (errorMessage.includes('Quota limit exceeded') || errorMessage.includes('quota-exceeded')) {
      setError("일일 데이터베이스 사용량을 초과하여 현재 사이트 이용이 제한되었습니다. 내일 다시 시도해 주세요.");
    } else {
      setError(`데이터를 불러오는 중 오류가 발생했습니다.\n현재 도메인: ${window.location.hostname}\n상세 에러: ${errorMessage}`);
    }
  }
  
  throw new Error(JSON.stringify(errInfo));
}

const uploadMedia = async (file: File, pathPrefix: string, onProgress?: (progress: number) => void): Promise<string> => {
  const cloudName = (import.meta as any).env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = (import.meta as any).env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    alert("미디어 업로드를 위해서는 Cloudinary 설정이 필요합니다.\n\n1. cloudinary.com 에 가입하세요.\n2. Settings > Upload 에서 'Upload preset'을 추가하고 'Unsigned'로 설정하세요.\n3. AI Studio의 Settings 메뉴에서 Environment Variables에 다음을 추가하세요:\n- VITE_CLOUDINARY_CLOUD_NAME: (대시보드의 Cloud Name)\n- VITE_CLOUDINARY_UPLOAD_PRESET: (생성한 preset 이름)");
    throw new Error("Cloudinary configuration missing");
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  
  const resourceType = 'auto'; // Use 'auto' to let Cloudinary detect the file type, better for mobile
  
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`);
    
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress((e.loaded / e.total) * 100);
      }
    };
    
    xhr.onload = () => {
      if (xhr.status === 200) {
        const response = JSON.parse(xhr.responseText);
        resolve(response.secure_url);
      } else {
        reject(new Error(`Cloudinary upload failed: ${xhr.statusText}`));
      }
    };
    
    xhr.onerror = () => reject(new Error('Cloudinary upload failed'));
    xhr.send(formData);
  });
};

const renderMediaUrl = (url: string) => {
  if (typeof url !== 'string') return null;
  if (url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|v\/|e\/))([a-zA-Z0-9_-]{11})/)) {
    return (
      <iframe 
        src={`https://www.youtube.com/embed/${url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|v\/|e\/))([a-zA-Z0-9_-]{11})/)?.[1]}`}
        className="w-full aspect-video rounded-2xl"
        allowFullScreen
      />
    );
  } else if (url.match(/(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/)) {
    return (
      <div className="flex flex-col items-center w-full overflow-hidden rounded-2xl">
        <TwitterEmbed id={url.match(/(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/)?.[1] || ''} />
        <p className="text-[10px] text-gray-400 mt-2 px-4 text-center break-keep">* 트위터 정책에 따라 영상이 재생되지 않을 수 있습니다. 원본 링크에서 확인해주세요.</p>
      </div>
    );
  } else if (url.match(/\.(mp4|webm|ogg|mov|m4v|avi|wmv)/i) || url.includes('video')) {
    return (
      <video 
        src={url} 
        className="w-full aspect-video rounded-2xl bg-black" 
        controls 
      />
    );
  } else {
    return (
      <a 
        href={url} 
        target="_blank" 
        rel="noreferrer" 
        className="flex items-center gap-2 text-blue-500 hover:text-blue-600 font-bold text-sm p-4"
      >
        <Link className="w-4 h-4" /> 외부 링크로 보기
      </a>
    );
  }
};

const getLinkedCardIds = (cardId: string, allCards: Card[]) => {
  const ids = new Set<string>([cardId]);
  const card = allCards.find(c => c.id === cardId);
  if (card?.linkedCardId) ids.add(card.linkedCardId);
  allCards.forEach(c => {
    if (c.linkedCardId === cardId) ids.add(c.id);
    if (card?.linkedCardId && c.linkedCardId === card.linkedCardId) ids.add(c.id);
  });
  return Array.from(ids);
};

function RichTextEditor({ value, onChange, placeholder, id, className }: { value: string, onChange: (val: string) => void, placeholder?: string, id?: string, className?: string }) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);

  const updateFormatState = () => {
    setIsBold(document.queryCommandState('bold'));
    setIsItalic(document.queryCommandState('italic'));
  };

  useEffect(() => {
    document.addEventListener('selectionchange', updateFormatState);
    return () => document.removeEventListener('selectionchange', updateFormatState);
  }, []);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      if (value === '') {
        editorRef.current.innerHTML = '';
      } else if (document.activeElement !== editorRef.current) {
        editorRef.current.innerHTML = value;
      }
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
  };

  const execCommand = (command: string) => {
    document.execCommand(command, false, undefined);
    updateFormatState();
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
      editorRef.current.focus();
    }
  };

  return (
    <div className={cn("w-full bg-white border border-gray-200 rounded-2xl overflow-hidden focus-within:ring-2 focus-within:ring-gray-200 transition-all", className)}>
      <div className="flex items-center gap-1 p-2 border-b border-gray-100 bg-gray-50">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execCommand('bold')}
          className={cn("w-8 h-8 flex items-center justify-center rounded-lg transition-colors", isBold ? "bg-gray-800 text-white" : "text-gray-500 hover:bg-gray-200 hover:text-gray-900")}
          title="굵게"
        >
          <span className="font-bold text-sm">B</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => execCommand('italic')}
          className={cn("w-8 h-8 flex items-center justify-center rounded-lg transition-colors", isItalic ? "bg-gray-800 text-white" : "text-gray-500 hover:bg-gray-200 hover:text-gray-900")}
          title="기울임"
        >
          <span className="italic text-sm font-serif">I</span>
        </button>
      </div>
      <div className="relative">
        <div
          id={id}
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onPaste={handlePaste}
          onKeyUp={updateFormatState}
          onMouseUp={updateFormatState}
          className="w-full px-4 py-3 text-sm outline-none overflow-y-auto"
          style={{ minHeight: '120px' }}
        />
        {(!value || value === '<br>') && (
          <div className="absolute top-3 left-4 text-gray-400 pointer-events-none text-sm">
            {placeholder}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [cardAverages, setCardAverages] = useState<{[key: string]: {overall: number, story: number, directing: number, count: number}}>({});
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<'전체' | '심성훈' | '이서언' | '기욱' | '진운' | '하우주'>('전체');
  const [rarityFilter, setRarityFilter] = useState<'all' | 4 | 5>('all');
  const [sortBy, setSortBy] = useState<'최신순' | '가나다순' | '출시일순' | '색상순' | '능력치순'>('최신순');
  const [searchQuery, setSearchQuery] = useState('');
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showReviewStatsModal, setShowReviewStatsModal] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [announcementText, setAnnouncementText] = useState('백야 카드는 두 장이 하나의 스토리를 공유하기 때문에, 둘 중 하나의 카드에만 감상평을 남겨도 다른 카드에 자동적으로 동기화됩니다.');
  const [isEditingAnnouncement, setIsEditingAnnouncement] = useState(false);
  const [editAnnouncementText, setEditAnnouncementText] = useState('');
  const [visibleCardCount, setVisibleCardCount] = useState(8);
  const [userIp, setUserIp] = useState<string>('');
  const [visitorId, setVisitorId] = useState<string>('');
  const isAdmin = user?.email === ADMIN_EMAIL;
  
  const scrollPosRef = useRef<number>(0);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const handleSelectCard = (card: Card) => {
    scrollPosRef.current = window.scrollY;
    setCurrentImageIndex(0);
    setSelectedCard(card);
    window.history.pushState({ cardId: card.id }, '', `?cardId=${card.id}`);
    window.scrollTo(0, 0);
  };

  const clearSelectedCard = () => {
    setSelectedCard(null);
    window.history.pushState({}, '', window.location.pathname);
  };

  const handleBackToList = () => {
    clearSelectedCard();
    setTimeout(() => {
      window.scrollTo(0, scrollPosRef.current);
    }, 10);
  };

  const [showStats, setShowStats] = useState(false);
  const [statsTab, setStatsTab] = useState<'reviewStats' | 'portfolioKpi' | 'bannedIps' | 'suggestions' | 'migration'>('reviewStats');
  const [migrationStatus, setMigrationStatus] = useState('');

  const handleMigration = async () => {
    try {
      setMigrationStatus('마이그레이션 준비 중...');
      const oldDb = getFirestore(db.app, 'ai-studio-dec0890d-db3f-452c-9842-ac5a9d08c9bd');

      setMigrationStatus('기존 카드 데이터 불러오는 중...');
      const oldCardsSnap = await getDocs(collection(oldDb, 'cards'));
      setMigrationStatus(`기존 카드 ${oldCardsSnap.docs.length}개 복사 중...`);
      for (const document of oldCardsSnap.docs) {
        await setDoc(doc(db, 'cards', document.id), document.data());
      }

      setMigrationStatus('기존 감상평 데이터 불러오는 중...');
      const oldReviewsSnap = await getDocs(collection(oldDb, 'reviews'));
      setMigrationStatus(`기존 감상평 ${oldReviewsSnap.docs.length}개 복사 중...`);
      for (const document of oldReviewsSnap.docs) {
        await setDoc(doc(db, 'reviews', document.id), document.data());
      }

      setMigrationStatus('기존 댓글 데이터 불러오는 중...');
      const oldCommentsSnap = await getDocs(collection(oldDb, 'comments'));
      setMigrationStatus(`기존 댓글 ${oldCommentsSnap.docs.length}개 복사 중...`);
      for (const document of oldCommentsSnap.docs) {
        await setDoc(doc(db, 'comments', document.id), document.data());
      }

      setMigrationStatus('기타 데이터(차단된 IP, 건의사항) 불러오는 중...');
      const oldBannedIpsSnap = await getDocs(collection(oldDb, 'bannedIps'));
      for (const document of oldBannedIpsSnap.docs) {
        await setDoc(doc(db, 'bannedIps', document.id), document.data());
      }

      const oldSuggestionsSnap = await getDocs(collection(oldDb, 'suggestions'));
      for (const document of oldSuggestionsSnap.docs) {
        await setDoc(doc(db, 'suggestions', document.id), document.data());
      }

      setMigrationStatus('마이그레이션 완료! 새로고침 해주세요.');
    } catch (error: any) {
      console.error(error);
      if (error.message.includes('Quota limit exceeded')) {
        setMigrationStatus('실패: 아직 기존 DB의 할당량이 초기화되지 않았습니다. 내일 오후 4시 이후에 다시 시도해주세요.');
      } else {
        setMigrationStatus('에러 발생: ' + error.message);
      }
    }
  };
  const [adminStats, setAdminStats] = useState({
    todayReviews: 0,
    totalReviews: 0,
    todayComments: 0,
    bestReviews: [] as { content: string, author: string, cardName: string, cardId: string }[],
    hotReviews: [] as { content: string, author: string, cardName: string, cardId: string }[],
    mostLovedCards: [] as { name: string, avg: number, count: number, cardId: string }[],
    characterStats: [] as { 
      character: string, 
      topWords: string[], 
      topRatedCards: { text: string, cardId: string }[], 
      topReviewedCards: { text: string, cardId: string }[], 
      highestLikedCard: { name: string, avg: number, count: number, maxLikes: number, cardId: string } | null
    }[],
    portfolio: {
      totalEngagements: 0,
      totalLikes: 0,
      totalComments: 0,
      uniqueReviewers: 0,
      repeatReviewers: 0,
      repeatRate: 0,
      avgReviewLength: 0,
      maxReviewLength: 0,
      longReviewRatio: 0,
      photoReviewRatio: 0,
      inDepthRatio: 0,
      overallAvgRating: 0,
      avgStoryRating: 0,
      avgDirectingRating: 0,
      ratedReviewsCount: 0,
      positiveRate: 0,
      engagementMultiplier: 0,
      ratingDistribution: [] as { star: number; count: number; pct: number }[],
      dailyTrends: [] as { date: string; displayDate: string; reviews: number; comments: number; total: number }[],
      peakDay: null as { date: string; count: number } | null,
      characterBreakdown: [] as { 
        character: string; 
        reviewCount: number; 
        pct: number; 
        totalLikes: number; 
        totalComments: number;
        avgRating: number; 
        cardCount: number; 
        density: number;
      }[],
      hourlyDistribution: [] as { hour: number; label: string; count: number; pct: number }[],
      peakHourRange: '',
      dayOfWeekDistribution: [] as { day: string; count: number; pct: number }[],
      weekendPct: 0,
      weekdayPct: 0,
      lengthSegments: {
        short: { count: 0, pct: 0 },
        medium: { count: 0, pct: 0 },
        long: { count: 0, pct: 0 }
      },
      rarityStats: {
        ssr: { count: 0, reviews: 0, avgRating: 0 },
        sr: { count: 0, reviews: 0, avgRating: 0 }
      },
      activeCardsCount: 0,
      totalCardsCount: 0,
      cardCoveragePct: 0,
      reviewsWithCommentsCount: 0,
      discussionConversionRate: 0,
      avgLikesPerReview: 0,
      ipAnalytics: {
        ipTrackedReviewsCount: 0,
        uniqueIpCount: 0,
        multiCardIpCount: 0,
        multiCardRepeatRate: 0,
        repeatReviewIpCount: 0,
        repeatReviewIpRate: 0,
        avgCardsPerIp: 0,
        avgReviewsPerIp: 0,
        maxCardsPerIp: 0,
        maxReviewsPerIp: 0,
        totalUniqueActiveIps: 0,
        multiCardActiveIps: 0,
        multiCardActiveRate: 0,
        segments: [
          { label: '1개 카드 참여', count: 0, pct: 0 },
          { label: '2~3개 카드 참여', count: 0, pct: 0 },
          { label: '4~6개 카드 참여', count: 0, pct: 0 },
          { label: '7개+ 카드 참여', count: 0, pct: 0 }
        ],
        topContributors: [] as { ip: string; distinctCardCount: number; totalReviewCount: number; totalCommentCount: number }[]
      },
      trafficStats: {
        hasData: false,
        trackedDays: 0,
        totalPageViews: 0,
        totalVisits: 0,
        totalUniqueVisitors: 0,
        medianDailyVisits: 0,
        peakDailyVisits: 0,
        peakTrafficDate: '',
        viralSpikeMultiplier: 0,
        mobilePct: 0,
        desktopPct: 0,
        referrers: [] as { label: string; count: number; pct: number }[]
      }
    }
  });
  const [statsTrendDays, setStatsTrendDays] = useState<7 | 14 | 30>(14);
  const [copiedPortfolioSummary, setCopiedPortfolioSummary] = useState(false);
  const [maskPortfolioIp, setMaskPortfolioIp] = useState(true);
  const [hoveredTrendDay, setHoveredTrendDay] = useState<{ date: string; displayDate: string; reviews: number; comments: number; total: number } | null>(null);
  const [isStatsLoading, setIsStatsLoading] = useState(false);
  const [bannedIps, setBannedIps] = useState<string[]>([]);
  const [allCardComments, setAllCardComments] = useState<Comment[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestionModal, setShowSuggestionModal] = useState(false);
  const [suggestionContent, setSuggestionContent] = useState('');

  useEffect(() => {
    if (!selectedCard) {
      setAllCardComments([]);
      return;
    }
    const q = query(collection(db, 'comments'), where('cardId', '==', selectedCard.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAllCardComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'comments', setFirestoreError));
    return () => unsubscribe();
  }, [selectedCard]);

  const getReviewNickname = (review: Review, allReviews: Review[]) => {
    if (review.nickname && review.nickname !== '익명') return review.nickname;
    const anonymousReviews = [...allReviews]
      .filter(r => !r.nickname || r.nickname === '익명')
      .sort((a, b) => (a.createdAt?.toMillis?.() || Date.now()) - (b.createdAt?.toMillis?.() || Date.now()));
    const uniqueIdentifiers = Array.from(new Set(anonymousReviews.map(r => r.visitorId || r.ip || r.id)));
    const userIndex = uniqueIdentifiers.indexOf(review.visitorId || review.ip || review.id);
    return `익명${userIndex + 1}`;
  };
  const [newCard, setNewCard] = useState<Partial<Card>>({
    name: '',
    imageUrls: [] as string[],
    gachaStartDate: '',
    gachaEndDate: '',
    rerunStartDate: '',
    rerunEndDate: '',
    releaseDate: '',
    pvUrl: '',
    pvUrl2: '',
    memoryIntroUrl: '',
    memoryIntroUrl2: '',
    attribute: '공격' as Card['attribute'],
    color: '레드' as Card['color'],
    type: '단독' as Card['type'],
    category: '백야' as Card['category'],
    character: '심성훈' as Card['character'],
    rarity: 5,
    linkedCardId: null
  });
  const [tempImageUrl, setTempImageUrl] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);

  // Review Form State
  const [reviewForm, setReviewForm] = useState({
    content: '',
    nickname: '',
    password: '',
    mediaUrls: [] as string[],
    mediaSizes: [] as number[],
    mediaUrlInput: '',
    isSpoiler: false,
    ratings: {
      overall: 0,
      story: 0,
      directing: 0
    }
  });
  const [reviewSortBy, setReviewSortBy] = useState<'latest' | 'oldest' | 'likes' | 'comments'>('latest');
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editReviewForm, setEditReviewForm] = useState<any>(null);
  const [uploadingReviewImage, setUploadingReviewImage] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [globalLightboxData, setGlobalLightboxData] = useState<{ urls: string[], index: number } | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const globalLightboxMountTime = useRef<number>(0);
  const lightboxSwiped = useRef<boolean>(false);

  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [reviewPage, setReviewPage] = useState(1);
  const reviewFileInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lightboxTouchStartX = useRef<number | null>(null);
  const reviewsPerPage = 5;

  useEffect(() => {
    if (globalLightboxData) {
      globalLightboxMountTime.current = Date.now();
      setIsZoomed(false);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [globalLightboxData]);

  useEffect(() => {
    if (selectedCard) {
      window.scrollTo(0, 0);
      setCurrentImageIndex(0);
      setReviewPage(1);
    }
  }, [selectedCard]);

  useEffect(() => {
    let id = localStorage.getItem('visitor_id');
    if (!id) {
      id = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem('visitor_id', id);
    }
    setVisitorId(id);
    (window as any).visitorId = id;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthReady(true);
      setLoading(false);
    });
    
    // Generate/Retrieve Visitor ID
    let vid = localStorage.getItem('visitor_id');
    if (!vid) {
      vid = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem('visitor_id', vid);
    }
    setVisitorId(vid);

    // Fetch user IP
    fetch('https://api.ipify.org?format=json')
      .then(res => res.json())
      .then(data => {
        setUserIp(data.ip);
      })
      .catch(err => console.error("Error fetching IP:", err));

    // Track visit and page views
    const trackVisit = async () => {
      const today = new Date().toISOString().split('T')[0];
      
      // Visitor ID (Persistent)
      let vid = localStorage.getItem('visitor_id');
      if (!vid) {
        vid = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        localStorage.setItem('visitor_id', vid);
      }
      
      // Session ID (Tab session)
      let sid = sessionStorage.getItem('session_id');
      if (!sid) {
        sid = Math.random().toString(36).substring(2, 15);
        sessionStorage.setItem('session_id', sid);
      }
      
      const lastVisitDate = localStorage.getItem('last_visit_date');
      const lastTrackedSessionId = sessionStorage.getItem('last_tracked_session_id');
      
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      const deviceType = isMobile ? 'mobile' : 'desktop';
      
      let browser = 'Other';
      const ua = navigator.userAgent;
      if (ua.includes('Chrome')) browser = 'Chrome';
      else if (ua.includes('Safari')) browser = 'Safari';
      else if (ua.includes('Firefox')) browser = 'Firefox';
      else if (ua.includes('Edge')) browser = 'Edge';
      
      let referrer = 'Direct';
      if (document.referrer) {
        try {
          referrer = new URL(document.referrer).hostname;
        } catch {
          referrer = 'Direct';
        }
      }
      const currentPath = selectedCard ? `card_${selectedCard.id}` : 'home';

      const statRef = doc(db, 'stats', today);
      
      const updateData: any = {
        pageViews: increment(1),
        [`paths.${currentPath.replace(/\./g, '_')}`]: increment(1),
        [`devices.${deviceType}`]: increment(1),
        [`browsers.${browser}`]: increment(1),
        [`referrers.${referrer.replace(/\./g, '_')}`]: increment(1),
        lastUpdated: serverTimestamp()
      };

      let isNewVisit = false;
      let isNewUniqueVisitor = false;

      // Unique Visitor: Once per visitor_id per day
      if (lastVisitDate !== today) {
        isNewUniqueVisitor = true;
        localStorage.setItem('last_visit_date', today);
      }
      
      // Visit (Session): Once per session_id
      if (lastTrackedSessionId !== sid) {
        isNewVisit = true;
        sessionStorage.setItem('last_tracked_session_id', sid);
      }

      if (isNewVisit) {
        updateData.visits = increment(1);
      }
      if (isNewUniqueVisitor) {
        updateData.uniqueVisitors = increment(1);
      }

      try {
        await updateDoc(statRef, updateData);
      } catch (error) {
        // If doc doesn't exist, set it
        const initialData = {
          date: today,
          pageViews: 1,
          visits: 1,
          uniqueVisitors: 1,
          paths: { [currentPath.replace(/\./g, '_')]: 1 },
          devices: { [deviceType]: 1 },
          browsers: { [browser]: 1 },
          referrers: { [referrer.replace(/\./g, '_')]: 1 },
          lastUpdated: serverTimestamp()
        };
        await setDoc(statRef, initialData, { merge: true });
      }
    };

    trackVisit();

    return () => unsubscribe();
  }, [selectedCard?.id]);

  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. ");
        }
      }
    }
    testConnection();
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'cards'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const cardList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Card));
      setCards(cardList);
      setIsInitialLoad(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'cards', setFirestoreError));
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isInitialLoad && cards.length > 0) {
      const urlParams = new URLSearchParams(window.location.search);
      const cardId = urlParams.get('cardId');
      if (cardId) {
        const card = cards.find(c => c.id === cardId);
        if (card) {
          setSelectedCard(card);
        }
      }
      setIsInitialLoad(false);
    }
  }, [cards, isInitialLoad]);

  useEffect(() => {
    const handlePopState = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const cardId = urlParams.get('cardId');
      if (cardId) {
        const card = cards.find(c => c.id === cardId);
        if (card) {
          setSelectedCard(card);
        }
      } else {
        setSelectedCard(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [cards]);

  useEffect(() => {
    if (selectedCard) {
      const updatedCard = cards.find(c => c.id === selectedCard.id);
      if (updatedCard && JSON.stringify(updatedCard) !== JSON.stringify(selectedCard)) {
        setSelectedCard(updatedCard);
      } else if (!updatedCard) {
        clearSelectedCard();
      }
    }
  }, [cards, selectedCard]);

  useEffect(() => {
    if (!selectedCard) {
      setReviews([]);
      return;
    }
    const linkedIds = getLinkedCardIds(selectedCard.id, cards).slice(0, 10);
    const q = query(
      collection(db, 'reviews'), 
      where('cardId', 'in', linkedIds)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reviewList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Review));
      setReviews(reviewList);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'reviews', setFirestoreError));
    return () => unsubscribe();
  }, [selectedCard]);

  const sortedReviews = useMemo(() => {
    return [...reviews].sort((a, b) => {
      if (reviewSortBy === 'likes') return (b.likes || 0) - (a.likes || 0);
      if (reviewSortBy === 'comments') return (b.commentCount || 0) - (a.commentCount || 0);
      if (reviewSortBy === 'oldest') return (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0);
      return (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);
    });
  }, [reviews, reviewSortBy]);

  const [reviewStats, setReviewStats] = useState<{
    todayReviews: number;
    totalReviews: number;
  }>({ todayReviews: 0, totalReviews: 0 });
  const [reviewStatsLoading, setReviewStatsLoading] = useState(false);

  const fetchReviewStats = async () => {
    setReviewStatsLoading(true);
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const reviewsSnapshot = await getDocs(collection(db, 'reviews'));
      const allReviews = reviewsSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Review));
      
      const validReviews = cards.length > 0 
        ? allReviews.filter(r => cards.some(c => c.id === r.cardId))
        : allReviews;

      const todayReviews = validReviews.filter(r => {
        if (!r.createdAt) return false;
        try {
          const reviewDate = typeof r.createdAt.toDate === 'function' 
            ? r.createdAt.toDate() 
            : new Date(r.createdAt);
          return reviewDate >= today;
        } catch {
          return false;
        }
      }).length;
      
      const totalReviews = validReviews.length;

      setReviewStats({
        todayReviews,
        totalReviews
      });
    } catch (error) {
      console.error('Error fetching review stats:', error);
    } finally {
      setReviewStatsLoading(false);
    }
  };

  useEffect(() => {
    if (showReviewStatsModal) {
      fetchReviewStats();
    }
  }, [showReviewStatsModal, cards]);

  useEffect(() => {
    if (cards.length > 0) {
      fetchReviewStats();
    }
  }, [cards.length]);

  useEffect(() => {
    if (isAdmin && showStats) {
      const fetchStats = async () => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const reviewsSnapshot = await getDocs(collection(db, 'reviews'));
        const allReviews = reviewsSnapshot.docs.map(d => ({id: d.id, ...d.data()} as Review));
        
        const commentsSnapshot = await getDocs(collection(db, 'comments'));
        const allComments = commentsSnapshot.docs.map(d => d.data() as Comment);

        // Filter out reviews for cards that no longer exist
        const validReviews = allReviews.filter(r => cards.some(c => c.id === r.cardId));

        const todayReviews = validReviews.filter(r => r.createdAt && r.createdAt.toDate() >= today).length;
        const totalReviews = validReviews.length;
        const todayComments = allComments.filter(c => c.createdAt && c.createdAt.toDate() >= today && cards.some(card => card.id === c.cardId)).length;

        const stripHtml = (html: string) => html.replace(/<[^>]*>?/gm, '');

        // Top 5 Best Reviews (by likes)
        const topLiked = [...validReviews]
          .sort((a, b) => (b.likes || 0) - (a.likes || 0))
          .slice(0, 5)
          .map(r => ({
            content: stripHtml(r.content).substring(0, 20) + '...',
            author: r.nickname,
            cardName: cards.find(c => c.id === r.cardId)?.name || '알 수 없음',
            cardId: r.cardId
          }));

        // Top 5 HOT Reviews (by comments)
        const topCommented = [...validReviews]
          .sort((a, b) => (b.commentCount || 0) - (a.commentCount || 0))
          .slice(0, 5)
          .map(r => ({
            content: stripHtml(r.content).substring(0, 20) + '...',
            author: r.nickname,
            cardName: cards.find(c => c.id === r.cardId)?.name || '알 수 없음',
            cardId: r.cardId
          }));
          
        const bestReviews = topLiked;
        const hotReviews = topCommented;

        // Top 5 Most Loved Cards (by average rating)
        const cardRatings = cards.map(card => {
          const linkedIds = getLinkedCardIds(card.id, cards);
          const cardReviews = allReviews.filter(r => linkedIds.includes(r.cardId));
          const ratedReviews = cardReviews.filter(r => r.ratings?.overall);
          const avg = ratedReviews.length > 0 
            ? ratedReviews.reduce((sum, r) => sum + r.ratings!.overall, 0) / ratedReviews.length 
            : 0;
          return { name: card.name, avg, count: ratedReviews.length, cardId: card.id };
        }).filter(c => c.count > 0);

        const mostLovedCards = [...cardRatings]
          .sort((a, b) => b.avg - a.avg || b.count - a.count)
          .slice(0, 5);
        
        const characterMap = new Map<string, { 
          cards: { name: string, avg: number, count: number, maxLikes: number, cardId: string }[], 
          words: string[] 
        }>();

        cards.forEach(card => {
          const linkedIds = getLinkedCardIds(card.id, cards);
          const cardReviews = allReviews.filter(r => linkedIds.includes(r.cardId));
          
          let avg = 0;
          let maxLikes = 0;
          const ratedReviews = cardReviews.filter(r => r.ratings?.overall);
          if (ratedReviews.length > 0) {
            avg = ratedReviews.reduce((sum, r) => sum + r.ratings!.overall, 0) / ratedReviews.length;
            maxLikes = Math.max(...cardReviews.map(r => r.likes || 0), 0);
          }

          if (card.character) {
            if (!characterMap.has(card.character)) {
              characterMap.set(card.character, { cards: [], words: [] });
            }
            const charData = characterMap.get(card.character)!;
            if (cardReviews.length > 0) {
              charData.cards.push({ name: card.name, avg, count: cardReviews.length, maxLikes, cardId: card.id });
              cardReviews.forEach(r => {
                const words = stripHtml(r.content).replace(/[^\w\s가-힣]/g, '').split(/\s+/);
                charData.words.push(...words);
              });
            }
          }
        });

        const stopWords = new Set(['너무', '진짜', '정말', '그리고', '근데', '이거', '저거', '그거', '이', '그', '저', '는', '은', '가', '에', '의', '도', '을', '를', '으로', '로', '에서', '과', '와', '다', '요', '입니다', '습니다', '하고', '해서', '하는', '할', '된', '될', '수', '있는', '없는', '같아요', '같다', '좋아요', '좋다', '많이', '조금', '아주', '매우', '잘', '못', '안', '더', '가장', '제일', '이런', '저런', '그런', '어떤', '무슨', '어떻게', '왜', '언제', '어디서', '누가', '무엇을', '어느', '아', '휴', '아이구', '아이쿠', '아이고', '어', '허', '헉', '허걱', '우와', '오', '와', '음', '응', '어머', '헐', 'ㅋㅋ', 'ㅎㅎ', 'ㅠㅠ', 'ㅜㅜ', '참', '좀', '수', '것', '들', '그냥', '다시', '이게', '저게', '그게', '내가', '네가', '우리가']);

        const characterStats = Array.from(characterMap.entries()).map(([character, data]) => {
          const wordCounts = new Map<string, number>();
          data.words.forEach(w => {
            if (w.length > 1 && !stopWords.has(w)) {
              wordCounts.set(w, (wordCounts.get(w) || 0) + 1);
            }
          });
          const topWords = Array.from(wordCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([word]) => word);

          return {
            character,
            topWords,
            topRatedCards: [...data.cards].sort((a, b) => b.avg - a.avg || b.count - a.count).slice(0, 3).map(c => ({ text: `${c.name} (${c.avg.toFixed(1)}점)`, cardId: c.cardId })),
            topReviewedCards: [...data.cards].sort((a, b) => b.count - a.count || b.avg - a.avg).slice(0, 3).map(c => ({ text: `${c.name} (${c.count}개)`, cardId: c.cardId })),
            highestLikedCard: [...data.cards].sort((a, b) => b.maxLikes - a.maxLikes || b.avg - a.avg)[0] || null
          };
        }).filter(stat => stat.topWords.length > 0 || stat.topRatedCards.length > 0);

        // --- PORTFOLIO & ENGAGEMENT METRICS CALCULATION ---
        const totalLikes = validReviews.reduce((sum, r) => sum + (r.likes || 0), 0);
        const validComments = allComments.filter(c => cards.some(card => card.id === c.cardId));
        const totalComments = validComments.length;
        const totalEngagements = totalReviews + totalComments + totalLikes;
        const engagementMultiplier = validReviews.length > 0 ? (totalLikes + totalComments) / validReviews.length : 0;

        // User Retention & Repeat Contribution
        const userReviewCounts = new Map<string, number>();
        validReviews.forEach(r => {
          const identifier = r.visitorId || r.ip || (r.nickname && r.nickname !== '익명' ? `nick:${r.nickname}` : null) || r.id;
          userReviewCounts.set(identifier, (userReviewCounts.get(identifier) || 0) + 1);
        });
        const uniqueReviewers = userReviewCounts.size;
        const repeatReviewers = Array.from(userReviewCounts.values()).filter(count => count >= 2).length;
        const repeatRate = uniqueReviewers > 0 ? (repeatReviewers / uniqueReviewers) * 100 : 0;

        // Content Quality & In-depth Reviews
        let totalChars = 0;
        let maxReviewLength = 0;
        let shortReviewCount = 0; // < 30 chars
        let mediumReviewCount = 0; // 30 ~ 99 chars
        let longReviewCount = 0; // >= 100 chars
        let photoReviewCount = 0;

        validReviews.forEach(r => {
          const plain = stripHtml(r.content || '').trim();
          const len = plain.length;
          totalChars += len;
          if (len > maxReviewLength) maxReviewLength = len;
          if (len < 30) shortReviewCount++;
          else if (len < 100) mediumReviewCount++;
          else longReviewCount++;

          if (r.mediaUrls && r.mediaUrls.length > 0) photoReviewCount++;
        });

        const avgReviewLength = validReviews.length > 0 ? Math.round(totalChars / validReviews.length) : 0;
        const longReviewRatio = validReviews.length > 0 ? (longReviewCount / validReviews.length) * 100 : 0;
        const photoReviewRatio = validReviews.length > 0 ? (photoReviewCount / validReviews.length) * 100 : 0;
        const inDepthCount = validReviews.filter(r => (stripHtml(r.content || '').trim().length >= 80) || (r.mediaUrls && r.mediaUrls.length > 0)).length;
        const inDepthRatio = validReviews.length > 0 ? (inDepthCount / validReviews.length) * 100 : 0;

        const lengthSegments = {
          short: {
            count: shortReviewCount,
            pct: validReviews.length > 0 ? (shortReviewCount / validReviews.length) * 100 : 0
          },
          medium: {
            count: mediumReviewCount,
            pct: validReviews.length > 0 ? (mediumReviewCount / validReviews.length) * 100 : 0
          },
          long: {
            count: longReviewCount,
            pct: validReviews.length > 0 ? (longReviewCount / validReviews.length) * 100 : 0
          }
        };

        // Multi-Axis Rating Satisfaction
        const ratedReviews = validReviews.filter(r => r.ratings?.overall);
        const overallAvgRating = ratedReviews.length > 0
          ? ratedReviews.reduce((sum, r) => sum + r.ratings!.overall, 0) / ratedReviews.length
          : 0;

        const storyRated = validReviews.filter(r => r.ratings?.story);
        const avgStoryRating = storyRated.length > 0
          ? storyRated.reduce((sum, r) => sum + r.ratings!.story, 0) / storyRated.length
          : 0;

        const directingRated = validReviews.filter(r => r.ratings?.directing);
        const avgDirectingRating = directingRated.length > 0
          ? directingRated.reduce((sum, r) => sum + r.ratings!.directing, 0) / directingRated.length
          : 0;

        const positiveRatingsCount = ratedReviews.filter(r => r.ratings!.overall >= 4).length;
        const positiveRate = ratedReviews.length > 0 ? (positiveRatingsCount / ratedReviews.length) * 100 : 0;
        const ratingDistribution = [5, 4, 3, 2, 1].map(star => {
          const count = ratedReviews.filter(r => Math.round(r.ratings!.overall) === star).length;
          return {
            star,
            count,
            pct: ratedReviews.length > 0 ? (count / ratedReviews.length) * 100 : 0
          };
        });

        // 24-Hour Hourly Activity Distribution
        const hourCounts = new Array(24).fill(0);
        let totalTimeTracked = 0;
        const trackDate = (rawDate: any) => {
          if (!rawDate) return;
          try {
            const d = typeof rawDate.toDate === 'function' ? rawDate.toDate() : new Date(rawDate);
            if (!isNaN(d.getTime())) {
              hourCounts[d.getHours()]++;
              totalTimeTracked++;
            }
          } catch {}
        };
        validReviews.forEach(r => trackDate(r.createdAt));
        validComments.forEach(c => trackDate(c.createdAt));

        const hourlyDistribution = hourCounts.map((count, hour) => ({
          hour,
          label: `${hour}시`,
          count,
          pct: totalTimeTracked > 0 ? (count / totalTimeTracked) * 100 : 0
        }));

        // Peak 3-Hour window
        let bestHourStart = 0;
        let maxWindowSum = 0;
        for (let h = 0; h < 24; h++) {
          const windowSum = hourCounts[h] + hourCounts[(h + 1) % 24] + hourCounts[(h + 2) % 24];
          if (windowSum > maxWindowSum) {
            maxWindowSum = windowSum;
            bestHourStart = h;
          }
        }
        const bestHourEnd = (bestHourStart + 3) % 24;
        const peakHourRange = totalTimeTracked > 0 
          ? `${bestHourStart}:00 ~ ${bestHourEnd}:00` 
          : '데이터 집계 중';

        // Day of Week Activity
        const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
        const dayCounts = new Array(7).fill(0);
        const trackDay = (rawDate: any) => {
          if (!rawDate) return;
          try {
            const d = typeof rawDate.toDate === 'function' ? rawDate.toDate() : new Date(rawDate);
            if (!isNaN(d.getTime())) {
              dayCounts[d.getDay()]++;
            }
          } catch {}
        };
        validReviews.forEach(r => trackDay(r.createdAt));
        validComments.forEach(c => trackDay(c.createdAt));
        const totalDayTracked = dayCounts.reduce((s: number, c: number) => s + c, 0);

        const dayOfWeekDistribution = dayNames.map((day, idx) => ({
          day,
          count: dayCounts[idx],
          pct: totalDayTracked > 0 ? (dayCounts[idx] / totalDayTracked) * 100 : 0
        }));

        const weekendCount = dayCounts[0] + dayCounts[6];
        const weekdayCount = dayCounts.slice(1, 6).reduce((s: number, c: number) => s + c, 0);
        const weekendPct = totalDayTracked > 0 ? (weekendCount / totalDayTracked) * 100 : 0;
        const weekdayPct = totalDayTracked > 0 ? (weekdayCount / totalDayTracked) * 100 : 0;

        // Card Rarity Breakdown (SSR vs SR)
        const ssrCards = cards.filter(c => c.rarity === 5);
        const srCards = cards.filter(c => c.rarity === 4);
        const ssrReviews = validReviews.filter(r => ssrCards.some(c => c.id === r.cardId));
        const srReviews = validReviews.filter(r => srCards.some(c => c.id === r.cardId));
        const ssrRated = ssrReviews.filter(r => r.ratings?.overall);
        const srRated = srReviews.filter(r => r.ratings?.overall);

        const rarityStats = {
          ssr: {
            count: ssrCards.length,
            reviews: ssrReviews.length,
            avgRating: ssrRated.length > 0 ? ssrRated.reduce((s, r) => s + r.ratings!.overall, 0) / ssrRated.length : 0
          },
          sr: {
            count: srCards.length,
            reviews: srReviews.length,
            avgRating: srRated.length > 0 ? srRated.reduce((s, r) => s + r.ratings!.overall, 0) / srRated.length : 0
          }
        };

        // Daily Trends (last 30 days)
        const getDateKey = (date: Date) => {
          const y = date.getFullYear();
          const m = String(date.getMonth() + 1).padStart(2, '0');
          const d = String(date.getDate()).padStart(2, '0');
          return `${y}-${m}-${d}`;
        };

        const dailyStatsMap = new Map<string, { reviews: number; comments: number }>();
        for (let i = 29; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          dailyStatsMap.set(getDateKey(d), { reviews: 0, comments: 0 });
        }

        validReviews.forEach(r => {
          if (r.createdAt) {
            const d = typeof r.createdAt.toDate === 'function' ? r.createdAt.toDate() : new Date(r.createdAt);
            const key = getDateKey(d);
            if (dailyStatsMap.has(key)) {
              dailyStatsMap.get(key)!.reviews++;
            }
          }
        });

        validComments.forEach(c => {
          if (c.createdAt) {
            const d = typeof c.createdAt.toDate === 'function' ? c.createdAt.toDate() : new Date(c.createdAt);
            const key = getDateKey(d);
            if (dailyStatsMap.has(key)) {
              dailyStatsMap.get(key)!.comments++;
            }
          }
        });

        const dailyTrends = Array.from(dailyStatsMap.entries()).map(([dateKey, counts]) => {
          const [, m, d] = dateKey.split('-');
          return {
            date: dateKey,
            displayDate: `${parseInt(m)}/${parseInt(d)}`,
            reviews: counts.reviews,
            comments: counts.comments,
            total: counts.reviews + counts.comments
          };
        });

        let peakDay: { date: string; count: number } | null = null;
        let maxDailyTotal = 0;
        dailyTrends.forEach(item => {
          if (item.total > maxDailyTotal) {
            maxDailyTotal = item.total;
            peakDay = { date: item.displayDate, count: item.total };
          }
        });

        // Character Breakdown with card count & density
        const charCounts = new Map<string, { count: number; likes: number; ratingSum: number; ratingCount: number; comments: number }>();
        validReviews.forEach(r => {
          const card = cards.find(c => c.id === r.cardId);
          const char = card?.character || '기타';
          if (!charCounts.has(char)) {
            charCounts.set(char, { count: 0, likes: 0, ratingSum: 0, ratingCount: 0, comments: 0 });
          }
          const entry = charCounts.get(char)!;
          entry.count++;
          entry.likes += (r.likes || 0);
          entry.comments += (r.commentCount || 0);
          if (r.ratings?.overall) {
            entry.ratingSum += r.ratings.overall;
            entry.ratingCount++;
          }
        });

        const characterBreakdown = Array.from(charCounts.entries())
          .map(([character, info]) => {
            const charCards = cards.filter(c => c.character === character);
            const cardCount = charCards.length;
            const density = cardCount > 0 ? (info.count / cardCount) : 0;
            return {
              character,
              reviewCount: info.count,
              pct: validReviews.length > 0 ? (info.count / validReviews.length) * 100 : 0,
              totalLikes: info.likes,
              totalComments: info.comments,
              avgRating: info.ratingCount > 0 ? (info.ratingSum / info.ratingCount) : 0,
              cardCount,
              density
            };
          })
          .sort((a, b) => b.reviewCount - a.reviewCount);

        // --- CARD COVERAGE & DISCUSSION CONVERSION ---
        const totalCardsCount = cards.length;
        const activeCardsCount = cards.filter(card => {
          const linkedIds = getLinkedCardIds(card.id, cards);
          return validReviews.some(r => linkedIds.includes(r.cardId));
        }).length;
        const cardCoveragePct = totalCardsCount > 0 ? (activeCardsCount / totalCardsCount) * 100 : 0;

        const commentReviewIds = new Set(validComments.map(c => c.reviewId).filter(Boolean));
        const reviewsWithCommentsCount = validReviews.filter(r => (r.commentCount || 0) > 0 || commentReviewIds.has(r.id)).length;
        const discussionConversionRate = validReviews.length > 0 ? (reviewsWithCommentsCount / validReviews.length) * 100 : 0;
        const avgLikesPerReview = validReviews.length > 0 ? totalLikes / validReviews.length : 0;

        // --- IP-BASED CROSS-CARD REPEAT ANALYSIS ---
        const getCanonicalCardKey = (cardId: string) => {
          const linked = getLinkedCardIds(cardId, cards).sort();
          return linked[0] || cardId;
        };

        const ipReviewsMap = new Map<string, { reviewCount: number; distinctCards: Set<string> }>();
        const ipTrackedReviews = validReviews.filter(r => typeof r.ip === 'string' && r.ip.trim().length > 0);

        ipTrackedReviews.forEach(r => {
          const ip = r.ip!.trim();
          if (!ipReviewsMap.has(ip)) {
            ipReviewsMap.set(ip, { reviewCount: 0, distinctCards: new Set<string>() });
          }
          const entry = ipReviewsMap.get(ip)!;
          entry.reviewCount++;
          entry.distinctCards.add(getCanonicalCardKey(r.cardId));
        });

        const uniqueIpCount = ipReviewsMap.size;
        let multiCardIpCount = 0;
        let repeatReviewIpCount = 0;
        let totalDistinctCardsSum = 0;
        let maxCardsPerIp = 0;
        let maxReviewsPerIp = 0;
        let seg1 = 0, seg23 = 0, seg46 = 0, seg7plus = 0;

        ipReviewsMap.forEach((info) => {
          const cardCnt = info.distinctCards.size;
          totalDistinctCardsSum += cardCnt;
          if (cardCnt >= 2) multiCardIpCount++;
          if (info.reviewCount >= 2) repeatReviewIpCount++;
          if (cardCnt > maxCardsPerIp) maxCardsPerIp = cardCnt;
          if (info.reviewCount > maxReviewsPerIp) maxReviewsPerIp = info.reviewCount;

          if (cardCnt === 1) seg1++;
          else if (cardCnt <= 3) seg23++;
          else if (cardCnt <= 6) seg46++;
          else seg7plus++;
        });

        const multiCardRepeatRate = uniqueIpCount > 0 ? (multiCardIpCount / uniqueIpCount) * 100 : 0;
        const repeatReviewIpRate = uniqueIpCount > 0 ? (repeatReviewIpCount / uniqueIpCount) * 100 : 0;
        const avgCardsPerIp = uniqueIpCount > 0 ? totalDistinctCardsSum / uniqueIpCount : 0;
        const avgReviewsPerIp = uniqueIpCount > 0 ? ipTrackedReviews.length / uniqueIpCount : 0;

        // Combined IP Activity (Reviews + Comments)
        const activeIpMap = new Map<string, { distinctCards: Set<string>; reviewCount: number; commentCount: number }>();
        ipTrackedReviews.forEach(r => {
          const ip = r.ip!.trim();
          if (!activeIpMap.has(ip)) {
            activeIpMap.set(ip, { distinctCards: new Set<string>(), reviewCount: 0, commentCount: 0 });
          }
          const entry = activeIpMap.get(ip)!;
          entry.reviewCount++;
          entry.distinctCards.add(getCanonicalCardKey(r.cardId));
        });

        validComments.forEach(c => {
          if (typeof c.ip === 'string' && c.ip.trim().length > 0 && c.cardId) {
            const ip = c.ip.trim();
            if (!activeIpMap.has(ip)) {
              activeIpMap.set(ip, { distinctCards: new Set<string>(), reviewCount: 0, commentCount: 0 });
            }
            const entry = activeIpMap.get(ip)!;
            entry.commentCount++;
            entry.distinctCards.add(getCanonicalCardKey(c.cardId));
          }
        });

        const totalUniqueActiveIps = activeIpMap.size;
        const multiCardActiveIps = Array.from(activeIpMap.values()).filter(v => v.distinctCards.size >= 2).length;
        const multiCardActiveRate = totalUniqueActiveIps > 0 ? (multiCardActiveIps / totalUniqueActiveIps) * 100 : 0;

        const topContributors = Array.from(activeIpMap.entries())
          .map(([ip, info]) => ({
            ip,
            distinctCardCount: info.distinctCards.size,
            totalReviewCount: info.reviewCount,
            totalCommentCount: info.commentCount
          }))
          .sort((a, b) => b.distinctCardCount - a.distinctCardCount || b.totalReviewCount - a.totalReviewCount || b.totalCommentCount - a.totalCommentCount)
          .slice(0, 5);

        const ipSegments = [
          { label: '1개 카드 참여', count: seg1, pct: uniqueIpCount > 0 ? (seg1 / uniqueIpCount) * 100 : 0 },
          { label: '2~3개 카드 참여', count: seg23, pct: uniqueIpCount > 0 ? (seg23 / uniqueIpCount) * 100 : 0 },
          { label: '4~6개 카드 참여', count: seg46, pct: uniqueIpCount > 0 ? (seg46 / uniqueIpCount) * 100 : 0 },
          { label: '7개+ 카드 참여', count: seg7plus, pct: uniqueIpCount > 0 ? (seg7plus / uniqueIpCount) * 100 : 0 }
        ];

        // --- SITE TRAFFIC, REFERRERS & VIRAL SPIKE (FROM stats COLLECTION) ---
        let trafficStats = {
          hasData: false,
          trackedDays: 0,
          totalPageViews: 0,
          totalVisits: 0,
          totalUniqueVisitors: 0,
          medianDailyVisits: 0,
          peakDailyVisits: 0,
          peakTrafficDate: '',
          viralSpikeMultiplier: 0,
          mobilePct: 0,
          desktopPct: 0,
          referrers: [] as { label: string; count: number; pct: number }[]
        };

        try {
          const statsSnap = await getDocs(collection(db, 'stats'));
          if (!statsSnap.empty) {
            let totalPageViews = 0;
            let totalVisits = 0;
            let totalUniqueVisitors = 0;
            let mobileCount = 0;
            let desktopCount = 0;
            let peakDailyVisits = 0;
            let peakTrafficDate = '';
            const dailyVisitArray: number[] = [];
            const refGroupMap = new Map<string, number>([
              ['X (트위터)', 0],
              ['직접 유입 / 링크', 0],
              ['검색 (구글/네이버)', 0],
              ['기타 유입', 0]
            ]);

            statsSnap.docs.forEach(d => {
              const data = d.data() as any;
              const pv = Number(data.pageViews || 0);
              const v = Number(data.visits || data.uniqueVisitors || 0);
              const uv = Number(data.uniqueVisitors || v || 0);
              totalPageViews += pv;
              totalVisits += v;
              totalUniqueVisitors += uv;

              if (uv > 0) dailyVisitArray.push(uv);
              if (uv > peakDailyVisits) {
                peakDailyVisits = uv;
                peakTrafficDate = data.date || d.id;
              }

              if (data.devices) {
                mobileCount += Number(data.devices.mobile || 0);
                desktopCount += Number(data.devices.desktop || 0);
              }

              if (data.referrers) {
                Object.entries(data.referrers).forEach(([rawHost, rawCount]) => {
                  const host = rawHost.toLowerCase();
                  const cnt = Number(rawCount || 0);
                  if (host.includes('t_co') || host.includes('twitter') || host.includes('x_com')) {
                    refGroupMap.set('X (트위터)', (refGroupMap.get('X (트위터)') || 0) + cnt);
                  } else if (host === 'direct' || host.includes('vercel_app') || host.includes('run_app') || host.includes('localhost')) {
                    refGroupMap.set('직접 유입 / 링크', (refGroupMap.get('직접 유입 / 링크') || 0) + cnt);
                  } else if (host.includes('google') || host.includes('naver') || host.includes('daum') || host.includes('bing')) {
                    refGroupMap.set('검색 (구글/네이버)', (refGroupMap.get('검색 (구글/네이버)') || 0) + cnt);
                  } else {
                    refGroupMap.set('기타 유입', (refGroupMap.get('기타 유입') || 0) + cnt);
                  }
                });
              }
            });

            const sortedDaily = [...dailyVisitArray].sort((a, b) => a - b);
            const mid = Math.floor(sortedDaily.length / 2);
            const medianDailyVisits = sortedDaily.length > 0
              ? (sortedDaily.length % 2 !== 0 ? sortedDaily[mid] : Math.round((sortedDaily[mid - 1] + sortedDaily[mid]) / 2))
              : 0;
            const viralSpikeMultiplier = medianDailyVisits > 0 ? peakDailyVisits / medianDailyVisits : 0;

            const totalDeviceCount = mobileCount + desktopCount;
            const totalRefCount = Array.from(refGroupMap.values()).reduce((s, c) => s + c, 0);
            const referrers = Array.from(refGroupMap.entries())
              .map(([label, count]) => ({
                label,
                count,
                pct: totalRefCount > 0 ? (count / totalRefCount) * 100 : 0
              }))
              .filter(r => r.count > 0)
              .sort((a, b) => b.count - a.count);

            trafficStats = {
              hasData: statsSnap.docs.length > 0 && totalPageViews > 0,
              trackedDays: statsSnap.docs.length,
              totalPageViews,
              totalVisits,
              totalUniqueVisitors,
              medianDailyVisits,
              peakDailyVisits,
              peakTrafficDate,
              viralSpikeMultiplier,
              mobilePct: totalDeviceCount > 0 ? (mobileCount / totalDeviceCount) * 100 : 0,
              desktopPct: totalDeviceCount > 0 ? (desktopCount / totalDeviceCount) * 100 : 0,
              referrers
            };
          }
        } catch (err) {
          console.warn('Could not load stats collection:', err);
        }

        setAdminStats({
          todayReviews,
          totalReviews,
          todayComments,
          bestReviews,
          hotReviews,
          mostLovedCards,
          characterStats,
          portfolio: {
            totalEngagements,
            totalLikes,
            totalComments,
            uniqueReviewers,
            repeatReviewers,
            repeatRate,
            avgReviewLength,
            maxReviewLength,
            longReviewRatio,
            photoReviewRatio,
            inDepthRatio,
            overallAvgRating,
            avgStoryRating,
            avgDirectingRating,
            ratedReviewsCount: ratedReviews.length,
            positiveRate,
            engagementMultiplier,
            ratingDistribution,
            dailyTrends,
            peakDay,
            characterBreakdown,
            hourlyDistribution,
            peakHourRange,
            dayOfWeekDistribution,
            weekendPct,
            weekdayPct,
            lengthSegments,
            rarityStats,
            activeCardsCount,
            totalCardsCount,
            cardCoveragePct,
            reviewsWithCommentsCount,
            discussionConversionRate,
            avgLikesPerReview,
            ipAnalytics: {
              ipTrackedReviewsCount: ipTrackedReviews.length,
              uniqueIpCount,
              multiCardIpCount,
              multiCardRepeatRate,
              repeatReviewIpCount,
              repeatReviewIpRate,
              avgCardsPerIp,
              avgReviewsPerIp,
              maxCardsPerIp,
              maxReviewsPerIp,
              totalUniqueActiveIps,
              multiCardActiveIps,
              multiCardActiveRate,
              segments: ipSegments,
              topContributors
            },
            trafficStats
          }
        });
      };
      setIsStatsLoading(true);
      fetchStats().finally(() => setIsStatsLoading(false));
    }
  }, [isAdmin, showStats, cards]);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'settings', 'announcement'), (docSnap) => {
      if (docSnap.exists()) {
        setAnnouncementText(docSnap.data().content);
      }
    }, (error) => {
      console.error("Error fetching announcement:", error);
    });
    return () => unsubscribe();
  }, []);

  const handleSaveAnnouncement = async () => {
    if (!isAdmin) return;
    try {
      await setDoc(doc(db, 'settings', 'announcement'), {
        content: editAnnouncementText
      }, { merge: true });
      setIsEditingAnnouncement(false);
      await customAlert('안내사항이 성공적으로 저장되었습니다.');
    } catch (error) {
      console.error("Error saving announcement:", error);
      await customAlert('안내사항 저장 중 오류가 발생했습니다.');
    }
  };

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'bannedIps'), (snapshot) => {
      setBannedIps(snapshot.docs.map(doc => doc.id));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'bannedIps');
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const unsubscribe = onSnapshot(collection(db, 'suggestions'), (snapshot) => {
      setSuggestions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'suggestions');
    });
    return () => unsubscribe();
  }, [isAdmin]);

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    
    try {
      if (editingCardId) {
        const cardRef = doc(db, 'cards', editingCardId);
        await updateDoc(cardRef, {
          ...newCard,
          updatedAt: serverTimestamp()
        });
        await customAlert('카드가 성공적으로 수정되었습니다.');
      } else {
        await addDoc(collection(db, 'cards'), {
          ...newCard,
          createdAt: serverTimestamp()
        });
        await customAlert('카드가 성공적으로 추가되었습니다.');
      }
      setShowAdminModal(false);
      setEditingCardId(null);
      setNewCard({
        name: '',
        imageUrls: [],
        gachaStartDate: '',
        gachaEndDate: '',
        rerunStartDate: '',
        rerunEndDate: '',
        releaseDate: '',
        pvUrl: '',
        pvUrl2: '',
        memoryIntroUrl: '',
        memoryIntroUrl2: '',
        attribute: '공격',
        color: '레드',
        type: '단독',
        character: '심성훈',
        category: '백야',
        rarity: 5,
        linkedCardId: null
      });
      setTempImageUrl('');
    } catch (error) {
      console.error("Error adding/updating card:", error);
      await customAlert('카드 저장에 실패했습니다.');
      handleFirestoreError(error, editingCardId ? OperationType.UPDATE : OperationType.CREATE, editingCardId ? `cards/${editingCardId}` : 'cards');
    }
  };

  const handleEditCard = (card: Card) => {
    setEditingCardId(card.id);
    const colorMap: Record<string, string> = {
      '빨강': '레드',
      '파랑': '블루',
      '노랑': '골드',
      '초록': '그린',
      '보라': '퍼플',
      '분홍': '핑크'
    };
    const newColor = colorMap[card.color] || card.color;

    setNewCard({
      name: card.name,
      imageUrls: card.imageUrls || [],
      gachaStartDate: card.gachaStartDate || '',
      gachaEndDate: card.gachaEndDate || '',
      rerunStartDate: card.rerunStartDate || '',
      rerunEndDate: card.rerunEndDate || '',
      releaseDate: card.releaseDate || '',
      pvUrl: card.pvUrl || '',
      pvUrl2: card.pvUrl2 || '',
      memoryIntroUrl: card.memoryIntroUrl || '',
      memoryIntroUrl2: card.memoryIntroUrl2 || '',
      attribute: card.attribute,
      color: newColor as any,
      type: card.type,
      category: card.category,
      character: card.character,
      rarity: card.rarity || 5,
      linkedCardId: card.linkedCardId || null
    });
    setShowAdminModal(true);
  };

  const handleDeleteCard = async (card: Card) => {
    if (!isAdmin) return;
    if (!(await customConfirm("정말 이 카드를 삭제하시겠습니까?"))) return;
    try {
      await deleteDoc(doc(db, 'cards', card.id));
      clearSelectedCard();
      await customAlert("카드가 삭제되었습니다.");
    } catch (error) {
      console.error("Error deleting card:", error);
      await customAlert("카드 삭제에 실패했습니다.");
      handleFirestoreError(error, OperationType.DELETE, `cards/${card.id}`);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    setUploadingImages(true);
    setUploadProgress(0);
    
    try {
      const uploadPromises = files.map(async (file) => {
        const isVideo = file.type.startsWith('video/');
        const limit = isVideo ? 100 : 10; // 100MB for video, 10MB for image (Cloudinary Free tier)
        if (file.size > limit * 1024 * 1024) {
          throw new Error(`${file.name}은(는) 너무 큽니다 (최대 ${limit}MB)`);
        }
        return uploadMedia(file, 'card', setUploadProgress);
      });
      
      const urls = await Promise.all(uploadPromises);
      setNewCard(prev => ({ ...prev, imageUrls: [...(prev.imageUrls || []), ...urls] }));
    } catch (error: any) {
      console.error("Error uploading images:", error);
      await customAlert(`이미지 업로드에 실패했습니다: ${error.message}\n\n[해결 방법]\nFirebase Storage 요금제 문제일 수 있습니다. .env 파일에 VITE_CLOUDINARY_CLOUD_NAME과 VITE_CLOUDINARY_UPLOAD_PRESET을 설정하여 무료로 미디어를 업로드하세요.`);
    } finally {
      setUploadingImages(false);
      setUploadProgress(null);
    }
  };

  const handleReviewImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    
    const currentTotalSize = reviewForm.mediaSizes.reduce((a, b) => a + b, 0);
    let newTotalSize = currentTotalSize;
    const validFiles: File[] = [];

    for (const file of files) {
      const isVideo = file.type.startsWith('video/');
      const limit = isVideo ? 5 : 3;
      if (file.size > limit * 1024 * 1024) {
        await customAlert(`'${file.name}' 파일 크기가 너무 큽니다.\n(이미지 최대 3MB, 영상 최대 5MB)`);
        if (e.target) e.target.value = '';
        return;
      }
      if (newTotalSize + file.size > 20 * 1024 * 1024) {
        await customAlert(`한 감상평 당 총 첨부파일 용량은 20MB를 초과할 수 없습니다.`);
        if (e.target) e.target.value = '';
        return;
      }
      newTotalSize += file.size;
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    setUploadingReviewImage(true);
    setUploadProgress(0);
    
    try {
      const uploadPromises = validFiles.map(async (file) => {
        const url = await uploadMedia(file, 'review', setUploadProgress);
        return { url, size: file.size };
      });
      
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.url);
      const sizes = results.map(r => r.size);

      setReviewForm(prev => ({ 
        ...prev, 
        mediaUrls: [...prev.mediaUrls, ...urls],
        mediaSizes: [...prev.mediaSizes, ...sizes]
      }));
    } catch (error: any) {
      console.error("Error uploading images:", error);
      await customAlert(`이미지 업로드에 실패했습니다: ${error.message}\n\n[해결 방법]\nFirebase Storage 요금제 문제일 수 있습니다. .env 파일에 VITE_CLOUDINARY_CLOUD_NAME과 VITE_CLOUDINARY_UPLOAD_PRESET을 설정하여 무료로 미디어를 업로드하세요.`);
    } finally {
      setUploadingReviewImage(false);
      setUploadProgress(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleEditReviewImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    
    const currentTotalSize = (editReviewForm.mediaSizes || []).reduce((a: number, b: number) => a + b, 0);
    let newTotalSize = currentTotalSize;
    const validFiles: File[] = [];

    for (const file of files) {
      const isVideo = file.type.startsWith('video/');
      const limit = isVideo ? 5 : 3;
      if (file.size > limit * 1024 * 1024) {
        await customAlert(`'${file.name}' 파일 크기가 너무 큽니다.\n(이미지 최대 3MB, 영상 최대 5MB)`);
        if (e.target) e.target.value = '';
        return;
      }
      if (newTotalSize + file.size > 20 * 1024 * 1024) {
        await customAlert(`한 감상평 당 총 첨부파일 용량은 20MB를 초과할 수 없습니다.`);
        if (e.target) e.target.value = '';
        return;
      }
      newTotalSize += file.size;
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    setUploadingReviewImage(true);
    setUploadProgress(0);
    
    try {
      const uploadPromises = validFiles.map(async (file) => {
        const url = await uploadMedia(file, 'review', setUploadProgress);
        return { url, size: file.size };
      });
      
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.url);
      const sizes = results.map(r => r.size);

      setEditReviewForm(prev => prev ? ({ 
        ...prev, 
        mediaUrls: [...prev.mediaUrls, ...urls],
        mediaSizes: [...(prev.mediaSizes || []), ...sizes]
      }) : null);
    } catch (error: any) {
      console.error("Error uploading images:", error);
      await customAlert(`이미지 업로드에 실패했습니다: ${error.message}\n\n[해결 방법]\nFirebase Storage 요금제 문제일 수 있습니다. .env 파일에 VITE_CLOUDINARY_CLOUD_NAME과 VITE_CLOUDINARY_UPLOAD_PRESET을 설정하여 무료로 미디어를 업로드하세요.`);
    } finally {
      setUploadingReviewImage(false);
      setUploadProgress(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleLikeReview = async (review: Review) => {
    const identifier = user ? user.uid : visitorId;
    if (!identifier) {
      await customAlert('좋아요를 누르려면 로그인이 필요하거나 방문자 ID를 가져올 수 있어야 합니다.');
      return;
    }

    const reviewRef = doc(db, 'reviews', review.id);
    const isLiked = review.likedBy?.includes(identifier);

    try {
      if (isLiked) {
        await updateDoc(reviewRef, {
          likes: increment(-1),
          likedBy: arrayRemove(identifier)
        });
      } else {
        await updateDoc(reviewRef, {
          likes: increment(1),
          likedBy: arrayUnion(identifier)
        });
      }
    } catch (error) {
      console.error('좋아요 처리 중 오류 발생:', error);
      handleFirestoreError(error, OperationType.UPDATE, `reviews/${review.id}`);
    }
  };

  const handleBanIp = async (ip: string | undefined) => {
    if (!ip || !isAdmin) return;
    if (await customConfirm(`정말로 이 IP(${ip})를 차단하시겠습니까? 차단된 IP는 글과 댓글을 작성할 수 없습니다.`)) {
      try {
        await setDoc(doc(db, 'bannedIps', ip), { bannedAt: serverTimestamp() });
        await customAlert("IP가 차단되었습니다.");
      } catch (error) {
        console.error("IP 차단 중 오류 발생:", error);
        await customAlert("IP 차단에 실패했습니다.");
      }
    }
  };

  const handleUnbanIp = async (ip: string) => {
    if (!isAdmin) return;
    if (await customConfirm(`이 IP(${ip})의 차단을 해제하시겠습니까?`)) {
      try {
        await deleteDoc(doc(db, 'bannedIps', ip));
        await customAlert("IP 차단이 해제되었습니다.");
      } catch (error) {
        console.error("IP 차단 해제 중 오류 발생:", error);
        await customAlert("IP 차단 해제에 실패했습니다.");
      }
    }
  };

  const handleAddSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggestionContent.trim()) return;

    try {
      await addDoc(collection(db, 'suggestions'), {
        content: suggestionContent,
        ip: userIp,
        createdAt: serverTimestamp()
      });
      setSuggestionContent('');
      setShowSuggestionModal(false);
      await customAlert("건의사항이 성공적으로 접수되었습니다. 감사합니다!");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'suggestions');
      await customAlert("건의사항 접수에 실패했습니다. 잠시 후 다시 시도해주세요.");
    }
  };

  const handleDeleteSuggestion = async (id: string) => {
    if (!isAdmin) return;
    if (await customConfirm("정말로 이 건의사항을 삭제하시겠습니까?")) {
      try {
        await deleteDoc(doc(db, 'suggestions', id));
        await customAlert("건의사항이 삭제되었습니다.");
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `suggestions/${id}`);
        await customAlert("삭제에 실패했습니다.");
      }
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("handleAddReview called");
    if (!selectedCard) return;
    
    if (bannedIps.includes(userIp)) {
      await customAlert("접근이 차단된 IP입니다. 부적절한 글 작성 및 도배 행위로 인해 차단되었을 수 있습니다.");
      return;
    }

    console.log("reviewForm.password length:", reviewForm.password.length);
    if (reviewForm.password.length < 4) {
      console.log("Password too short");
      await customAlert("비밀번호는 4자리 이상이어야 합니다. (작성하신 글을 수정하거나 삭제할 때 필요합니다.)");
      return;
    }
    if (reviewForm.ratings.overall < 0.5) {
      await customAlert("총평(별점)은 필수입니다.");
      return;
    }
    const cleanContent = reviewForm.content.replace(/<[^>]*>?/gm, '').trim();
    if (!cleanContent) {
      await customAlert("내용을 입력해주세요.");
      return;
    }
    try {
      console.log("Adding review...");
      await addDoc(collection(db, 'reviews'), {
        cardId: selectedCard.id,
        content: reviewForm.content,
        nickname: reviewForm.nickname || '익명',
        password: reviewForm.password || '',
        mediaUrls: reviewForm.mediaUrlInput ? [...reviewForm.mediaUrls, reviewForm.mediaUrlInput] : reviewForm.mediaUrls,
        isSpoiler: reviewForm.isSpoiler,
        ratings: reviewForm.ratings ? {
          overall: reviewForm.ratings.overall || 0,
          story: reviewForm.ratings.story || 0,
          directing: reviewForm.ratings.directing || 0
        } : null,
        likes: 0,
        likedBy: [],
        commentCount: 0,
        ip: userIp,
        visitorId: visitorId,
        createdAt: serverTimestamp()
      });
      console.log("Review added successfully");
      if (typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
        (window as any).gtag('event', 'submit_review');
      }
      setReviewForm({ content: '', nickname: '', password: '', mediaUrls: [], mediaSizes: [], mediaUrlInput: '', isSpoiler: false, ratings: { overall: 0, story: 0, directing: 0 } });
    } catch (error) {
      console.error("Error adding review:", error);
      await customAlert("감상평 등록에 실패했습니다. 다시 시도해주세요.");
      handleFirestoreError(error, OperationType.CREATE, 'reviews');
    }
  };

  const handleUpdateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReviewId || !editReviewForm) return;
    const review = reviews.find(r => r.id === editingReviewId);
    if (!review) return;

    try {
      const reviewRef = doc(db, 'reviews', editingReviewId);
      
      // Ensure mediaUrls is updated correctly
      const currentMediaUrls = editReviewForm.mediaUrls || [];
      const finalMediaUrls = editReviewForm.mediaUrlInput 
        ? [...currentMediaUrls, editReviewForm.mediaUrlInput]
        : currentMediaUrls;

      const reviewPassword = review.password || '';
      const formPassword = editReviewForm.password || '';
      
      if (!isAdmin && formPassword !== reviewPassword) {
        await customAlert("비밀번호가 일치하지 않습니다.");
        return;
      }
      if (!editReviewForm.ratings || editReviewForm.ratings.overall < 0.5) {
        await customAlert("총평(별점)은 필수입니다.");
        return;
      }
      const cleanContent = (editReviewForm.content || '').replace(/<[^>]*>?/gm, '').trim();
      if (!cleanContent) {
        await customAlert("내용을 입력해주세요.");
        return;
      }

      await updateDoc(reviewRef, {
        content: editReviewForm.content || '',
        nickname: editReviewForm.nickname || '익명',
        mediaUrls: finalMediaUrls,
        isSpoiler: editReviewForm.isSpoiler || false,
        ratings: editReviewForm.ratings ? {
          overall: editReviewForm.ratings.overall || 0,
          story: editReviewForm.ratings.story || 0,
          directing: editReviewForm.ratings.directing || 0
        } : null,
        updatedAt: serverTimestamp()
      });
      setEditingReviewId(null);
      setEditReviewForm(null);
      await customAlert("수정되었습니다.");
    } catch (error: any) {
      console.error("Error updating review:", error);
      await customAlert(`수정에 실패했습니다: ${error.message}`);
    }
  };

  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);
  const [touchEndX, setTouchEndX] = useState<number | null>(null);
  const [touchEndY, setTouchEndY] = useState<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.targetTouches[0].clientX);
    setTouchStartY(e.targetTouches[0].clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null || touchStartY === null) return;
    const currentTouchEndX = e.changedTouches[0].clientX;
    const currentTouchEndY = e.changedTouches[0].clientY;
    setTouchEndX(currentTouchEndX);
    setTouchEndY(currentTouchEndY);

    const swipeDistanceX = currentTouchEndX - touchStartX;
    const swipeDistanceY = currentTouchEndY - touchStartY;
    
    // Swipe right (from left to right) to go back
    // Ensure it's mostly horizontal (X distance > 100, Y distance < 50)
    if (swipeDistanceX > 100 && Math.abs(swipeDistanceY) < 50) {
      handleBackToList();
    }
    
    setTouchStartX(null);
    setTouchStartY(null);
    setTouchEndX(null);
    setTouchEndY(null);
  };

  const handleDeleteReview = async (review: Review) => {
    // Admin can delete everything
    if (isAdmin) {
      if (!(await customConfirm("관리자 권한으로 삭제하시겠습니까?"))) return;
    } else {
      const pwd = await customPrompt("삭제하려면 비밀번호를 입력하세요:");
      if (pwd === null) return;
      if (pwd !== review.password) {
        await customAlert("비밀번호가 일치하지 않습니다.");
        return;
      }
    }
    try {
      await deleteDoc(doc(db, 'reviews', review.id));
      await customAlert("삭제되었습니다.");
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `reviews/${review.id}`);
    }
  };

  const filteredCards = (() => {
    let list = activeTab === '전체' ? cards : cards.filter(c => c.character === activeTab);
    
    if (rarityFilter !== 'all') {
      list = list.filter(c => (c.rarity || 5) === rarityFilter);
    }

    if (searchQuery.trim() !== '') {
      list = list.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    
    const charOrder = ['심성훈', '이서언', '기욱', '진운', '하우주'];
    const getCharIndex = (char: string) => {
      const idx = charOrder.indexOf(char);
      return idx === -1 ? 999 : idx;
    };

    const colorOrder = ['레드', '블루', '골드', '그린', '퍼플', '핑크'];
    const getColorIndex = (color: string) => {
      const idx = colorOrder.indexOf(color);
      return idx === -1 ? 999 : idx;
    };

    const compareLatest = (a: Card, b: Card) => {
      const dateA = a.releaseDate || a.gachaStartDate || '';
      const dateB = b.releaseDate || b.gachaStartDate || '';
      if (dateA === dateB) {
        const charDiff = getCharIndex(a.character) - getCharIndex(b.character);
        if (charDiff !== 0) return charDiff;
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      }
      return dateB.localeCompare(dateA);
    };

    switch(sortBy) {
      case '가나다순':
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
      case '출시일순':
        return [...list].sort((a, b) => {
          const dateA = a.releaseDate || a.gachaStartDate || '';
          const dateB = b.releaseDate || b.gachaStartDate || '';
          if (dateA === dateB) {
            return getCharIndex(a.character) - getCharIndex(b.character);
          }
          return dateA.localeCompare(dateB);
        });
      case '색상순':
        return [...list].sort((a, b) => {
          const colorDiff = getColorIndex(a.color) - getColorIndex(b.color);
          if (colorDiff !== 0) return colorDiff;
          return compareLatest(a, b);
        });
      case '능력치순':
        return [...list].sort((a, b) => {
          const attrDiff = a.attribute.localeCompare(b.attribute);
          if (attrDiff !== 0) return attrDiff;
          return compareLatest(a, b);
        });
      default: // 최신순
        return [...list].sort(compareLatest);
    }
  })();

  useEffect(() => {
    setVisibleCardCount(8);
  }, [activeTab, rarityFilter, sortBy, searchQuery]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCardCount((prev) => prev + 8);
        }
      },
      { threshold: 0.1 }
    );
    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }
    return () => observer.disconnect();
  }, [filteredCards.length]);

  const getThemeColor = (char: string) => {
    switch(char) {
      case '심성훈': return 'bg-[#F4F0F8]'; // Soft Lavender
      case '이서언': return 'bg-[#F0F6FA]'; // Soft Ice Blue
      case '기욱': return 'bg-[#FFF0F5]'; // Soft Coral Pink
      case '진운': return 'bg-[#FDF0F0]'; // Soft Crimson
      case '하우주': return 'bg-[#FFF5ED]'; // Soft Orange
      default: return 'bg-[#F8F9FA]'; // Off-white
    }
  };

  const getAccentColor = (char: string) => {
    switch(char) {
      case '심성훈': return 'text-[#8B78A5]';
      case '이서언': return 'text-[#7BA4C4]';
      case '기욱': return 'text-[#D48C9A]';
      case '진운': return 'text-[#B85C5C]';
      case '하우주': return 'text-[#D49A6A]';
      default: return 'text-gray-600';
    }
  };

  const getButtonColor = (char: string) => {
    switch(char) {
      case '심성훈': return 'bg-gradient-to-r from-[#8B78A5] to-[#A393BA]';
      case '이서언': return 'bg-gradient-to-r from-[#7BA4C4] to-[#92B6D1]';
      case '기욱': return 'bg-gradient-to-r from-[#D48C9A] to-[#E3A3B0]';
      case '진운': return 'bg-gradient-to-r from-[#B85C5C] to-[#C97575]';
      case '하우주': return 'bg-gradient-to-r from-[#D49A6A] to-[#E3B085]';
      default: return 'bg-gradient-to-r from-gray-700 to-gray-600';
    }
  };

  useEffect(() => {
    const fetchAverages = async () => {
      try {
        const reviewsSnapshot = await getDocs(collection(db, 'reviews'));
        const allReviewsData = reviewsSnapshot.docs.map(doc => doc.data() as Review);
        
        const averages: {[key: string]: {overall: number, story: number, directing: number, count: number}} = {};
        
        cards.forEach(card => {
          const linkedIds = getLinkedCardIds(card.id, cards);
          const cardReviews = allReviewsData.filter(r => linkedIds.includes(r.cardId));
          const ratedReviews = cardReviews.filter(r => r.ratings?.overall);
          
          let overall = 0, story = 0, directing = 0, count = ratedReviews.length;
          
          if (count > 0) {
            overall = ratedReviews.reduce((sum, r) => sum + (r.ratings?.overall || 0), 0) / count;
            
            const storyReviews = ratedReviews.filter(r => r.ratings?.story && r.ratings.story > 0);
            if (storyReviews.length > 0) {
              story = storyReviews.reduce((sum, r) => sum + (r.ratings?.story || 0), 0) / storyReviews.length;
            }
            
            const directingReviews = ratedReviews.filter(r => r.ratings?.directing && r.ratings.directing > 0);
            if (directingReviews.length > 0) {
              directing = directingReviews.reduce((sum, r) => sum + (r.ratings?.directing || 0), 0) / directingReviews.length;
            }
          }
          
          averages[card.id] = { overall, story, directing, count };
        });
        
        setCardAverages(averages);
      } catch (error) {
        console.error("Error fetching reviews for averages:", error);
      }
    };
    
    if (cards.length > 0) {
      fetchAverages();
    }
  }, [cards]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex flex-col items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="flex flex-col items-center gap-6"
        >
          <div className="relative w-16 h-16">
            <motion.div 
              className="absolute inset-0 border-4 border-gray-200 rounded-full"
            />
            <motion.div 
              className="absolute inset-0 border-4 border-gray-900 rounded-full border-t-transparent"
              animate={{ rotate: 360 }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
            />
            <motion.div 
              className="absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              <div className="w-2 h-2 bg-gray-900 rounded-full" />
            </motion.div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <h2 className="text-lg font-bold text-gray-900 tracking-widest uppercase">Love and Deepspace</h2>
            <p className="text-xs text-gray-500 font-medium tracking-widest uppercase animate-pulse">Loading Archive...</p>
            {firestoreError && (
              <p className="text-red-500 text-[10px] font-bold max-w-xs text-center mt-4 leading-relaxed">
                {firestoreError}
              </p>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  if (firestoreError && cards.length === 0) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex flex-col items-center justify-center p-6">
        <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl border border-red-100 max-w-lg w-full text-center space-y-8">
          <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto text-red-500 shadow-inner">
            <AlertCircle className="w-10 h-10" />
          </div>
          <div className="space-y-4">
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">데이터를 불러올 수 없습니다</h2>
            <div className="bg-red-50/50 p-6 rounded-2xl border border-red-100 text-left">
              <p className="text-xs text-red-600 font-bold mb-2 uppercase tracking-widest">에러 상세 내용</p>
              <p className="text-sm text-red-500 leading-relaxed whitespace-pre-wrap font-medium">
                {firestoreError}
              </p>
            </div>
            <div className="p-5 bg-gray-50 rounded-2xl border border-gray-100 text-left">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">현재 접속 도메인 (Firebase 등록 필요)</p>
              <code className="text-xs text-gray-700 break-all font-mono bg-white px-2 py-1 rounded border border-gray-200 block">
                {window.location.hostname}
              </code>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed px-4">
              위의 도메인이 Firebase 콘솔의 <span className="font-bold text-gray-600">Authentication &gt; Settings &gt; Authorized domains</span>에 정확히 등록되어 있는지 다시 한번 확인해 주세요.
            </p>
          </div>
          <button 
            onClick={() => window.location.reload()}
            className="w-full py-5 bg-gray-900 text-white font-bold rounded-2xl hover:bg-gray-800 transition-all shadow-lg shadow-gray-200 cursor-pointer text-lg"
          >
            페이지 새로고침
          </button>
        </div>
      </div>
    );
  }

  const currentTheme = selectedCard ? getThemeColor(selectedCard.character) : getThemeColor(activeTab);
  const currentAccent = selectedCard ? getAccentColor(selectedCard.character) : getAccentColor(activeTab);
  const currentButton = selectedCard ? getButtonColor(selectedCard.character) : getButtonColor(activeTab);

  return (
    <div className={cn("min-h-screen transition-colors duration-500 font-sans text-gray-900 flex", currentTheme)}>
      <CustomDialog />
      {/* Sidebar */}
      <aside className={cn(
        "w-64 fixed inset-y-0 left-0 bg-white/80 backdrop-blur-xl border-r border-gray-200 z-[100] flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.02)] transition-transform duration-300 lg:translate-x-0 pt-[max(env(safe-area-inset-top),3rem)] lg:pt-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full",
        selectedCard && !isSidebarOpen && "hidden lg:flex"
      )}>
        <div className="p-8 flex items-center justify-between lg:block">
          <div 
            className="min-w-0 cursor-pointer hover:opacity-70 transition-opacity"
            onClick={() => {
              clearSelectedCard();
              setActiveTab('전체');
              setIsSidebarOpen(false);
              window.scrollTo(0, 0);
            }}
          >
            <h1 className="text-xl font-bold tracking-tight text-gray-900 leading-tight whitespace-nowrap">
              러브앤딥스페이스
            </h1>
            <p className="mt-1 text-[9px] font-black text-gray-400 uppercase tracking-[0.2em]">Card Archive</p>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden p-2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto custom-scrollbar">
          {['전체', '심성훈', '이서언', '기욱', '진운', '하우주'].map((tab) => (
            <button
              key={tab}
              onClick={() => {
                clearSelectedCard();
                setActiveTab(tab as any);
                setIsSidebarOpen(false);
                window.scrollTo(0, 0);
              }}
              className={cn(
                "w-full text-left px-5 py-4 rounded-2xl text-sm font-bold transition-all relative overflow-hidden group cursor-pointer",
                activeTab === tab ? cn("text-white shadow-lg", currentButton) : "text-gray-500 hover:bg-white/60 hover:text-gray-900"
              )}
            >
              <span className="relative z-10">{tab}</span>
              {activeTab === tab && (
                <motion.div 
                  layoutId="activeTabBg"
                  className="absolute inset-0 bg-white/20"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />
              )}
            </button>
          ))}
          
          {/* Mobile Rules */}
          <div className="lg:hidden mt-8 px-2 space-y-6 pb-8">
            <div className="bg-white/90 backdrop-blur-md rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-6">
                <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
                  <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-sm", currentButton)}>
                    <Shield className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-gray-900 tracking-tight leading-tight">아카이브 이용 규칙</h3>
                </div>
                <div className="space-y-4 text-xs leading-relaxed text-gray-600 font-medium">
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
                    <p>본 아카이브는 러브앤딥스페이스 카드 감상평을 자유롭게 나누는 공간입니다.</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
                    <p>특정 캐릭터에 대한 혐오 발언이나 비하, 취향 존중을 벗어난 무분별한 비난은 엄격히 금지됩니다.</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
                    <p>유저 간의 친목 도모, 네임드화, 타 커뮤니티 언급 등 분쟁을 조장할 수 있는 행위는 엄격히 금지됩니다.</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0" />
                    <p className="text-red-600 font-bold">부적절한 콘텐츠 작성 및 도배 시 예고 없이 IP가 차단될 수 있습니다.</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
                    <p>스포일러가 포함된 감상평 및 댓글은 반드시 <span className="font-bold text-amber-500">스포일러 체크</span>를 해주시기 바랍니다.</p>
                  </div>
                </div>
              </div>

              <div className="h-px bg-gray-100 mx-6" />

              <div className="p-6">
                <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
                  <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-sm", currentButton)}>
                    <UploadCloud className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-gray-900 tracking-tight leading-tight">서버 최적화를 위한 권장 사항</h3>
                </div>
                <div className="space-y-4 text-xs leading-relaxed text-gray-600 font-medium">
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-300 mt-1.5 shrink-0" />
                    <p>
                      안정적인 서버 운영을 위해 유튜브, 트위터 등 <span className="text-amber-500 font-bold">URL 삽입이 가능한 미디어는 가급적 URL로 첨부</span>해 주시길 적극 권장합니다. 직접 업로드 대신 URL을 사용하시면 서버 부하를 크게 줄일 수 있습니다.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-300 mt-1.5 shrink-0" />
                    <p>
                      부득이하게 기기 내의 미디어를 직접 업로드하실 경우, 서버 과부하 방지를 위해 첨부파일 용량이 제한됩니다. <span className="text-amber-500 font-bold">(이미지 최대 3MB, 영상 최대 5MB, 감상평 당 총 20MB 이하)</span>
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-300 mt-1.5 shrink-0" />
                    <p>
                      전체 서버의 미디어 저장 할당량이 한정되어 있으므로, 불필요한 중복 업로드나 지나치게 큰 파일 업로드는 자제하여 매너 있는 이용을 부탁드립니다.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </nav>

        <div className="p-6 border-t border-gray-200/50 bg-white/30">
          {isAdmin && (
            <div className="space-y-2">
              <button 
                onClick={() => {
                  setEditingCardId(null);
                  setNewCard({
                    name: '',
                    imageUrls: [] as string[],
                    gachaStartDate: '',
                    gachaEndDate: '',
                    rerunStartDate: '',
                    rerunEndDate: '',
                    pvUrl: '',
                    memoryIntroUrl: '',
                    attribute: '공격' as Card['attribute'],
                    color: '레드' as Card['color'],
                    type: '단독' as Card['type'],
                    category: '백야' as Card['category'],
                    character: '심성훈' as Card['character']
                  });
                  setShowAdminModal(true);
                  setIsSidebarOpen(false);
                }}
                className={cn("w-full flex items-center justify-center gap-2 px-4 py-3 text-white transition-all rounded-xl text-sm font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 cursor-pointer", currentButton)}
              >
                <Plus className="w-4 h-4" />
                카드 추가
              </button>
              <button 
                onClick={() => {
                  setShowStats(true);
                  setIsSidebarOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-all rounded-xl text-sm font-bold border border-indigo-100 cursor-pointer"
              >
                <BarChart3 className="w-4 h-4" />
                통계 보기
              </button>
            </div>
          )}
          
          <button 
            onClick={() => {
              setShowSuggestionModal(true);
              setIsSidebarOpen(false);
            }}
            className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-3 bg-rose-50 text-rose-600 hover:bg-rose-100 transition-all rounded-xl text-sm font-bold border border-rose-100 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            익명 건의함
          </button>

          {user ? (
            <button 
              onClick={logOut}
              className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-3 text-gray-500 hover:bg-white transition-colors rounded-xl text-sm font-bold border border-transparent hover:border-gray-200 hover:shadow-sm"
              title={user.email || ''}
            >
              <LogOut className="w-4 h-4" />
              로그아웃
            </button>
          ) : (
            <button 
              onClick={signIn}
              className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-3 border border-gray-200 hover:bg-white hover:shadow-sm transition-all rounded-xl text-sm font-bold text-gray-600"
            >
              <LogIn className="w-4 h-4" />
              관리자 로그인
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className={cn(
        "flex-1 transition-all duration-500", 
        !selectedCard ? "lg:ml-64 p-6 lg:p-12 pt-[calc(1.5rem+max(env(safe-area-inset-top),3rem))] lg:pt-[calc(3rem+env(safe-area-inset-top))]" : "lg:ml-64 p-0"
      )}>
        {!selectedCard && (
          <div className="lg:hidden flex items-center justify-between mb-6 gap-2">
            <div className="flex items-center gap-2 flex-1">
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 bg-white rounded-xl border border-gray-200 shadow-sm text-gray-600 cursor-pointer shrink-0"
              >
                <Menu className="w-6 h-6" />
              </button>
              <div className="relative flex-1 max-w-[200px]">
                <input
                  type="text"
                  placeholder="카드 검색"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowAnnouncementModal(true)}
                className="p-2 bg-white rounded-xl border border-gray-200 shadow-sm text-gray-600 flex items-center gap-2 text-xs font-bold cursor-pointer shrink-0"
              >
                <Info className="w-5 h-5 text-blue-500" />
                <span className="hidden sm:inline">안내</span>
              </button>
              <button
                onClick={() => setShowReviewStatsModal(true)}
                className="p-2 bg-white rounded-xl border border-gray-200 shadow-sm text-gray-600 flex items-center gap-2 text-xs font-bold cursor-pointer shrink-0 hover:bg-gray-50 transition-colors"
                title="감상평 현황"
              >
                <BarChart3 className="w-5 h-5 text-indigo-500" />
                <span className="hidden sm:inline">감상평 현황</span>
              </button>
            </div>
          </div>
        )}
        {selectedCard && (
          <header className="sticky top-0 z-40 bg-white/70 backdrop-blur-md border-b border-gray-200 shadow-sm pt-[max(env(safe-area-inset-top),3rem)] lg:pt-0">
            <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setIsSidebarOpen(true)}
                  className="lg:hidden p-2 bg-white rounded-xl border border-gray-200 shadow-sm text-gray-600"
                >
                  <Menu className="w-6 h-6" />
                </button>
                <div className="flex items-center gap-2 cursor-pointer group" onClick={handleBackToList}>
                  <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center transition-all group-hover:scale-105 shadow-sm", currentButton)}>
                    <ChevronRight className="w-5 h-5 text-white rotate-180" />
                  </div>
                  <h1 className="text-xl font-bold tracking-tight text-gray-900 group-hover:text-gray-600 transition-colors">
                    목록으로 돌아가기
                  </h1>
                </div>
              </div>
            </div>
          </header>
        )}

        <div className={cn("max-w-7xl mx-auto", selectedCard ? "px-4 py-8 lg:px-8 lg:py-12" : "")}>
        {!selectedCard ? (
          <div>
            <div>
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                  <h2 className="text-3xl font-bold text-gray-900">카드 아카이브</h2>
                  <div className="hidden lg:flex relative">
                    <input
                      type="text"
                      placeholder="카드 이름 검색"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                    />
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAnnouncementModal(true)}
                    className="hidden lg:flex items-center gap-1.5 bg-white/50 border border-gray-200 px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-white transition-colors focus:outline-none cursor-pointer"
                  >
                    <Info className="w-3.5 h-3.5 text-blue-500" />
                    <span className="hidden sm:inline">안내</span>
                  </button>
                  <button
                    onClick={() => setShowReviewStatsModal(true)}
                    className="hidden lg:flex items-center gap-1.5 bg-white/50 border border-gray-200 px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-white transition-colors focus:outline-none cursor-pointer"
                  >
                    <BarChart3 className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="hidden sm:inline">감상평 현황</span>
                  </button>
                  <button
                    onClick={() => setShowRulesModal(true)}
                    className="hidden lg:flex items-center gap-1.5 bg-white/50 border border-gray-200 px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-white transition-colors focus:outline-none cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">이용 규칙</span>
                  </button>
                  <select 
                    className="bg-white/50 border border-gray-200 px-4 py-2 rounded-xl text-xs font-bold text-gray-600 focus:outline-none"
                    value={rarityFilter}
                    onChange={(e) => setRarityFilter(e.target.value === 'all' ? 'all' : Number(e.target.value) as any)}
                  >
                    <option value="all">전체 성급</option>
                    <option value="5">★5</option>
                    <option value="4">★4</option>
                  </select>
                  <select 
                    className="bg-white/50 border border-gray-200 px-4 py-2 rounded-xl text-xs font-bold text-gray-600 focus:outline-none"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                  >
                    <option value="최신순">최신순</option>
                    <option value="출시일순">출시일순</option>
                    <option value="색상순">색상순</option>
                    <option value="능력치순">능력치순</option>
                  </select>
                </div>
              </div>
              {filteredCards.length === 0 ? (
                <div className="py-32 text-center bg-white/30 rounded-3xl border border-dashed border-gray-300">
                  <p className="text-gray-400 font-medium text-lg">등록된 카드가 없습니다.</p>
                </div>
              ) : (
                <div className="space-y-12">
                  {sortBy === '색상순' || sortBy === '능력치순' ? (
                    (() => {
                      const groups: { [key: string]: Card[] } = {};
                      filteredCards.forEach(card => {
                        const key = sortBy === '색상순' ? card.color : card.attribute;
                        if (!groups[key]) groups[key] = [];
                        groups[key].push(card);
                      });
                      
                      return Object.entries(groups).map(([groupName, groupCards]) => (
                        <div key={groupName} className="p-8 rounded-[2.5rem] bg-white/40 border border-white/60 backdrop-blur-sm shadow-sm">
                          <div className="flex items-center gap-4 mb-8">
                            <div className={cn(
                              "w-1.5 h-8 rounded-full",
                              sortBy === '색상순' ? (
                                groupName === '레드' ? "bg-red-500" :
                                groupName === '블루' ? "bg-blue-500" :
                                groupName === '골드' ? "bg-yellow-500" :
                                groupName === '그린' ? "bg-green-500" :
                                groupName === '퍼플' ? "bg-purple-500" :
                                groupName === '핑크' ? "bg-pink-500" : "bg-gray-900"
                              ) : "bg-gray-700"
                            )} />
                            <h3 className="text-2xl font-bold text-gray-900">{groupName === '체력' ? 'HP' : groupName}</h3>
                            <span className="text-sm font-bold text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{groupCards.length}</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                            <AnimatePresence mode="popLayout">
                              {groupCards.map((card) => (
                                <CardItem 
                                  key={card.id} 
                                  card={card} 
                                  setSelectedCard={handleSelectCard} 
                                  average={cardAverages[card.id]}
                                />
                              ))}
                            </AnimatePresence>
                          </div>
                        </div>
                      ));
                    })()
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                      <AnimatePresence mode="popLayout">
                        {filteredCards.slice(0, visibleCardCount).map((card) => (
                          <CardItem 
                            key={card.id} 
                            card={card} 
                            setSelectedCard={handleSelectCard} 
                            average={cardAverages[card.id]}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                  {visibleCardCount < filteredCards.length && (
                    <div ref={loadMoreRef} className="h-20 flex items-center justify-center">
                      <Loader2 className="w-6 h-6 text-gray-400 animate-spin" />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div 
            className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Left: Card Image, Info, PV */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 max-h-[calc(100vh-6rem)] overflow-y-auto custom-scrollbar pr-2 pb-8 space-y-8">
              <motion.div 
                layoutId={selectedCard.id}
                className="relative rounded-3xl overflow-hidden border border-gray-200 bg-white aspect-[3/4]"
              >
                {selectedCard.imageUrls && selectedCard.imageUrls.filter(url => url).length > 0 ? (
                  <div className="relative w-full h-full group cursor-zoom-in touch-manipulation" onClick={() => setGlobalLightboxData({ urls: selectedCard.imageUrls, index: currentImageIndex })}>
                    <AnimatePresence mode="wait">
                      <motion.img 
                        key={currentImageIndex}
                        src={selectedCard.imageUrls[currentImageIndex]} 
                        alt={selectedCard.name}
                        className="w-full h-full object-cover"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.05 }}
                        transition={{ duration: 0.3 }}
                        referrerPolicy="no-referrer"
                      />
                    </AnimatePresence>
                    
                    {selectedCard.imageUrls.filter(url => url).length > 1 && (
                      <>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setCurrentImageIndex(prev => (prev - 1 + selectedCard.imageUrls.length) % selectedCard.imageUrls.length);
                          }}
                          className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/20 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/40 transition-all opacity-100 sm:opacity-0 sm:group-hover:opacity-100 z-10"
                        >
                          <ChevronLeft className="w-6 h-6" />
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setCurrentImageIndex(prev => (prev + 1) % selectedCard.imageUrls.length);
                          }}
                          className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/20 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/40 transition-all opacity-100 sm:opacity-0 sm:group-hover:opacity-100 z-10"
                        >
                          <ChevronRight className="w-6 h-6" />
                        </button>
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                          {selectedCard.imageUrls.filter(url => url).map((_, idx) => (
                            <div 
                              key={idx}
                              className={cn(
                                "w-1.5 h-1.5 rounded-full transition-all",
                                idx === currentImageIndex ? "bg-white w-4" : "bg-white/40"
                              )}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                    <ImageIcon className="w-12 h-12 text-gray-300" />
                  </div>
                )}
                
                <button 
                  onClick={handleBackToList}
                  className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/90 shadow-lg flex items-center justify-center hover:bg-white transition-colors text-gray-900 z-50"
                >
                  <X className="w-5 h-5" />
                </button>
                {isAdmin && (
                  <div className="absolute top-4 right-4 flex gap-2 z-50">
                    <button 
                      onClick={() => handleEditCard(selectedCard)}
                      className="w-10 h-10 rounded-full bg-white/90 shadow-lg flex items-center justify-center hover:bg-blue-50 hover:text-blue-500 transition-colors text-gray-900"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => handleDeleteCard(selectedCard)}
                      className="w-10 h-10 rounded-full bg-white/90 shadow-lg flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-colors text-gray-900"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </motion.div>

              {/* Card Info */}
              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
                <div className="mb-6">
                  <div className={cn("text-xs font-black uppercase tracking-[0.2em] mb-2", currentAccent)}>
                    {selectedCard.character}
                  </div>
                  <h2 className="text-3xl lg:text-4xl font-bold tracking-tight text-gray-900 leading-tight flex items-center gap-3">
                    <span className={cn(
                      "text-2xl lg:text-3xl",
                      (selectedCard.rarity || 5) === 5 ? "text-amber-400" : "text-purple-400"
                    )}>★{(selectedCard.rarity || 5)}</span>
                    {selectedCard.name}
                  </h2>
                </div>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100 shadow-sm">
                    <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1 font-bold">Category</p>
                    <div className="text-xs font-bold text-gray-900">{selectedCard.category}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100 shadow-sm">
                    <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1 font-bold">Color</p>
                    <div className={cn(
                      "text-xs font-bold",
                      (selectedCard.color === '레드' || selectedCard.color === '빨강') && "text-red-500",
                      (selectedCard.color === '블루' || selectedCard.color === '파랑') && "text-blue-500",
                      (selectedCard.color === '골드' || selectedCard.color === '노랑') && "text-amber-600",
                      (selectedCard.color === '그린' || selectedCard.color === '초록') && "text-green-500",
                      (selectedCard.color === '퍼플' || selectedCard.color === '보라') && "text-purple-500",
                      (selectedCard.color === '핑크' || selectedCard.color === '분홍') && "text-pink-500",
                    )}>
                      {selectedCard.color}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100 shadow-sm">
                    <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1 font-bold">Attribute</p>
                    <div className="text-xs font-bold text-gray-900">
                      {selectedCard.attribute === '체력' ? 'HP' : selectedCard.attribute}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100 shadow-sm">
                    <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1 font-bold">Type</p>
                    <p className="font-bold text-xs">{selectedCard.type}</p>
                  </div>
                </div>

                {/* Gacha & Rerun Dates */}
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {(selectedCard.gachaStartDate || selectedCard.gachaEndDate) && (
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100 shadow-sm">
                      <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1 font-bold flex items-center gap-1.5">
                        <Calendar className="w-3 h-3" /> Gacha Period
                      </p>
                      <div className="text-[11px] font-bold text-gray-700">
                        {selectedCard.gachaStartDate} {selectedCard.gachaStartDate && selectedCard.gachaEndDate && '~'} {selectedCard.gachaEndDate}
                      </div>
                    </div>
                  )}
                  {(selectedCard.rerunStartDate || selectedCard.rerunEndDate) && (
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100 shadow-sm">
                      <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1 font-bold flex items-center gap-1.5">
                        <Calendar className="w-3 h-3" /> Rerun Period
                      </p>
                      <div className="text-[11px] font-bold text-gray-700">
                        {selectedCard.rerunStartDate} {selectedCard.rerunStartDate && selectedCard.rerunEndDate && '~'} {selectedCard.rerunEndDate}
                      </div>
                    </div>
                  )}
                </div>

                {cardAverages[selectedCard.id] && cardAverages[selectedCard.id].count > 0 && (
                  <div className="mt-6 pt-6 border-t border-gray-50 grid grid-cols-3 gap-4">
                    <div className="text-center group/stat">
                      <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1 font-bold">Overall</p>
                      <div className="flex items-center justify-center gap-1.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="text-base font-black text-gray-900">{cardAverages[selectedCard.id].overall.toFixed(1)}</span>
                      </div>
                    </div>
                    <div className="text-center group/stat">
                      <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1 font-bold">Story</p>
                      <span className="text-base font-black text-gray-900">{cardAverages[selectedCard.id].story > 0 ? cardAverages[selectedCard.id].story.toFixed(1) : '-'}</span>
                    </div>
                    <div className="text-center group/stat">
                      <p className="text-[9px] uppercase tracking-widest text-gray-400 mb-1 font-bold">Directing</p>
                      <span className="text-base font-black text-gray-900">{cardAverages[selectedCard.id].directing > 0 ? cardAverages[selectedCard.id].directing.toFixed(1) : '-'}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* PV Section */}
              {(selectedCard.pvUrl || selectedCard.pvUrl2) && (
                <div id="pv-section" className="space-y-4">
                  <h3 className="text-lg font-bold flex items-center gap-2 text-gray-800 px-2">
                    <Play className={cn("w-5 h-5", currentAccent)} />
                    PV 영상
                  </h3>
                  <div className="space-y-4">
                    {selectedCard.pvUrl && (
                      <div className="p-4 rounded-3xl bg-white border border-gray-100 shadow-sm">
                        {renderMediaUrl(selectedCard.pvUrl)}
                      </div>
                    )}
                    {selectedCard.pvUrl2 && (
                      <div className="p-4 rounded-3xl bg-white border border-gray-100 shadow-sm">
                        {renderMediaUrl(selectedCard.pvUrl2)}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Memory Intro Section */}
              {(selectedCard.memoryIntroUrl || selectedCard.memoryIntroUrl2) && (
                <div id="memory-intro-section" className="space-y-4">
                  <h3 className="text-lg font-bold flex items-center gap-2 text-gray-800 px-2">
                    <Play className={cn("w-5 h-5", currentAccent)} />
                    메모리 소개 영상
                  </h3>
                  <div className="space-y-4">
                    {selectedCard.memoryIntroUrl && (
                      <div className="p-4 rounded-3xl bg-white border border-gray-100 shadow-sm">
                        {renderMediaUrl(selectedCard.memoryIntroUrl)}
                      </div>
                    )}
                    {selectedCard.memoryIntroUrl2 && (
                      <div className="p-4 rounded-3xl bg-white border border-gray-100 shadow-sm">
                        {renderMediaUrl(selectedCard.memoryIntroUrl2)}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Reviews */}
            <div className="lg:col-span-7 space-y-10">
              <div className="space-y-12">

                {/* Review Form */}
                <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm">
                  <h3 className="text-2xl font-bold mb-8 flex items-center gap-3 text-gray-900">
                    <MessageSquare className={cn("w-6 h-6", currentAccent)} />
                    감상평 남기기
                  </h3>
                  <form onSubmit={handleAddReview} className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
                      <div className="lg:col-span-3 space-y-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">닉네임</label>
                        <input 
                          type="text"
                          placeholder="익명"
                          className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
                          value={reviewForm.nickname}
                          onChange={e => setReviewForm(prev => ({ ...prev, nickname: e.target.value }))}
                        />
                      </div>
                      <div className="lg:col-span-4 space-y-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">비밀번호</label>
                        <input 
                          type="password"
                          autoComplete="new-password"
                          placeholder="4자리 이상"
                          className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
                          value={reviewForm.password}
                          onChange={e => setReviewForm(prev => ({ ...prev, password: e.target.value }))}
                          required
                        />
                        <p className="text-[9px] text-gray-400 ml-1 font-medium">* 작성하신 글을 수정하거나 삭제할 때 필요합니다.</p>
                      </div>

                      {/* Ratings */}
                      <div className="lg:col-span-12 grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-3">
                            <span className="flex items-center gap-1">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> 총평 (필수)
                            </span>
                          </label>
                          <div className="flex items-center gap-2">
                            <StarRatingInput 
                              value={reviewForm.ratings.overall}
                              onChange={(val) => setReviewForm(prev => ({ ...prev, ratings: { ...prev.ratings, overall: val } }))}
                              required
                            />
                            <span className="text-sm font-bold text-amber-600 w-8 text-center">{reviewForm.ratings.overall.toFixed(1)}</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-3">
                            <span className="leading-none">스토리 (선택)</span>
                            {reviewForm.ratings.story > 0 && (
                              <button 
                                onClick={(e) => { e.preventDefault(); setReviewForm(prev => ({ ...prev, ratings: { ...prev.ratings, story: 0 } })); }}
                                className="text-[9px] text-gray-400 hover:text-gray-600 underline leading-none"
                              >
                                초기화
                              </button>
                            )}
                          </label>
                          <div className="flex items-center gap-2">
                            <StarRatingInput 
                              value={reviewForm.ratings.story}
                              onChange={(val) => setReviewForm(prev => ({ ...prev, ratings: { ...prev.ratings, story: val } }))}
                            />
                            <span className="text-sm font-bold text-gray-500 w-8 text-center">{reviewForm.ratings.story > 0 ? reviewForm.ratings.story.toFixed(1) : '-'}</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-3">
                            <span className="leading-none">마음흔적 연출 (선택)</span>
                            {reviewForm.ratings.directing > 0 && (
                              <button 
                                onClick={(e) => { e.preventDefault(); setReviewForm(prev => ({ ...prev, ratings: { ...prev.ratings, directing: 0 } })); }}
                                className="text-[9px] text-gray-400 hover:text-gray-600 underline leading-none"
                              >
                                초기화
                              </button>
                            )}
                          </label>
                          <div className="flex items-center gap-2">
                            <StarRatingInput 
                              value={reviewForm.ratings.directing}
                              onChange={(val) => setReviewForm(prev => ({ ...prev, ratings: { ...prev.ratings, directing: val } }))}
                            />
                            <span className="text-sm font-bold text-gray-500 w-8 text-center">{reviewForm.ratings.directing > 0 ? reviewForm.ratings.directing.toFixed(1) : '-'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-12 space-y-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">미디어 URL (이미지, 유튜브 또는 트위터 링크)</label>
                        <div className="flex gap-2">
                          <input 
                            type="text"
                            placeholder="https://..."
                            className="flex-1 min-w-0 bg-gray-50 border border-gray-100 rounded-xl px-3 py-2.5 sm:px-4 sm:py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
                            value={reviewForm.mediaUrlInput}
                            onChange={e => setReviewForm(prev => ({ ...prev, mediaUrlInput: e.target.value }))}
                          />
                          <button 
                            type="button"
                            onClick={() => {
                              if (reviewForm.mediaUrlInput) {
                                setReviewForm(prev => ({ 
                                  ...prev, 
                                  mediaUrls: [...prev.mediaUrls, prev.mediaUrlInput],
                                  mediaSizes: [...prev.mediaSizes, 0],
                                  mediaUrlInput: ''
                                }));
                              }
                            }}
                            className="px-3 sm:px-6 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition-all text-xs font-bold whitespace-nowrap min-w-[50px] sm:min-w-[70px]"
                          >
                            추가
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {reviewForm.mediaUrls.map((url, index) => {
                            const twitterMatch = url.match(/(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/);
                            const youtubeMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]+)/);
                            return (
                              <div key={index} className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded-lg text-xs border border-gray-200">
                                {twitterMatch ? (
                                  <div className="flex items-center gap-1 text-blue-500 font-bold">
                                    <Twitter className="w-3 h-3" />
                                    <span className="truncate max-w-[100px]">트위터</span>
                                  </div>
                                ) : youtubeMatch ? (
                                  <div className="flex items-center gap-1 text-red-600 font-bold">
                                    <Youtube className="w-3 h-3" />
                                    <span className="truncate max-w-[100px]">유튜브</span>
                                  </div>
                                ) : (
                                  <span className="truncate max-w-[100px]">{url}</span>
                                )}
                                <button 
                                  type="button"
                                  onClick={() => setReviewForm(prev => ({ 
                                    ...prev, 
                                    mediaUrls: prev.mediaUrls.filter((_, i) => i !== index)
                                  }))}
                                  className="text-gray-500 hover:text-red-500 ml-1"
                                >
                                  ×
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 w-full">
                      <button 
                        type="button"
                        onClick={() => reviewFileInputRef.current?.click()}
                        disabled={uploadingReviewImage}
                        className={`flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 text-xs font-bold text-gray-600 ${uploadingReviewImage ? 'min-w-[120px]' : ''}`}
                      >
                        {uploadingReviewImage ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span className="whitespace-nowrap">{uploadProgress !== null ? `${Math.round(uploadProgress)}%` : '업로드 중...'}</span>
                          </>
                        ) : (
                          <>
                            <Paperclip className="w-4 h-4" />
                            <span>파일 첨부</span>
                          </>
                        )}
                      </button>
                      <input 
                        ref={reviewFileInputRef}
                        type="file"
                        multiple
                        accept="image/*,video/*"
                        onChange={handleReviewImageUpload}
                        disabled={uploadingReviewImage}
                        className="hidden"
                      />
                      <div className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl">
                        <input 
                          type="checkbox"
                          id="spoiler-review"
                          checked={reviewForm.isSpoiler}
                          onChange={e => setReviewForm(prev => ({ ...prev, isSpoiler: e.target.checked }))}
                          className="w-4 h-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500"
                        />
                        <label htmlFor="spoiler-review" className="text-xs font-bold text-gray-500 cursor-pointer whitespace-nowrap">스포일러 포함</label>
                      </div>
                    </div>

                    <div className="w-full space-y-1.5 px-1 mt-2">
                      <div className="flex justify-between text-[10px] font-bold text-gray-400">
                        <span>첨부파일 용량 (최대 20MB)</span>
                        <span>{(reviewForm.mediaSizes.reduce((a, b) => a + b, 0) / (1024 * 1024)).toFixed(1)}MB / 20MB</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div 
                          className={cn("h-full transition-all duration-300", reviewForm.mediaSizes.reduce((a, b) => a + b, 0) > 18 * 1024 * 1024 ? "bg-red-500" : "bg-blue-500")}
                          style={{ width: `${Math.min(100, (reviewForm.mediaSizes.reduce((a, b) => a + b, 0) / (20 * 1024 * 1024)) * 100)}%` }}
                        />
                      </div>
                    </div>

                    {reviewForm.mediaUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {reviewForm.mediaUrls.map((url, index) => {
                          const twitterMatch = url.match(/(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/);
                          const youtubeMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]+)/);
                          return (
                            <div key={index} className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-100 group bg-gray-50 flex items-center justify-center">
                              {twitterMatch ? (
                                <div className="flex flex-col items-center gap-1 text-blue-500">
                                  <Twitter className="w-5 h-5" />
                                  <span className="text-[8px] font-bold">트위터</span>
                                </div>
                              ) : youtubeMatch ? (
                                <div className="flex flex-col items-center gap-1 text-red-600">
                                  <Youtube className="w-5 h-5" />
                                  <span className="text-[8px] font-bold">유튜브</span>
                                </div>
                              ) : url.match(/\.(mp4|webm|ogg|mov|m4v|avi|wmv)/i) || url.includes('video') ? (
                                <video src={url} className="w-full h-full object-cover" />
                              ) : (
                                <img src={url} alt={`Preview ${index}`} className="w-full h-full object-cover" />
                              )}
                              <button 
                                type="button"
                                onClick={() => setReviewForm(prev => ({ 
                                  ...prev, 
                                  mediaUrls: prev.mediaUrls.filter((_, i) => i !== index),
                                  mediaSizes: prev.mediaSizes.filter((_, i) => i !== index)
                                }))}
                                className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">내용</label>
                      <RichTextEditor
                        id="review-content"
                        placeholder="카드 스토리에 대한 감상을 자유롭게 적어주세요..."
                        value={reviewForm.content}
                        onChange={val => setReviewForm(prev => ({ ...prev, content: val }))}
                        className="bg-gray-50 border-gray-100"
                      />
                    </div>
                    
                    <button 
                      type="submit"
                      className={cn("w-full py-4 text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2", currentButton)}
                    >
                      <Send className="w-4 h-4" />
                      감상평 등록하기
                    </button>
                  </form>
                </div>

                <div className="space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3 shrink-0">
                      <MessageSquare className={cn("w-7 h-7", currentAccent)} />
                      감상평
                      <span className="text-sm font-bold text-gray-400 ml-1">{reviews.length}</span>
                    </h2>
                    <div className="flex items-center gap-1 sm:gap-2 bg-gray-100/50 p-1 rounded-xl overflow-x-auto hide-scrollbar">
                      {[
                        { id: 'latest', label: '최신순' },
                        { id: 'oldest', label: '오래된순' },
                        { id: 'likes', label: '좋아요순' },
                        { id: 'comments', label: '댓글순' }
                      ].map((sort) => (
                        <button
                          key={sort.id}
                          onClick={() => setReviewSortBy(sort.id as any)}
                          className={cn(
                            "px-2.5 sm:px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap shrink-0",
                            reviewSortBy === sort.id 
                              ? "bg-white text-gray-900 shadow-sm" 
                              : "text-gray-400 hover:text-gray-600"
                          )}
                        >
                          {sort.label}
                        </button>
                      ))}
                    </div>
                  </div>
                {reviews.length === 0 ? (
                  <div className="py-32 text-center bg-white/30 rounded-3xl border border-dashed border-gray-300">
                    <p className="text-gray-400 font-medium text-lg">아직 작성된 감상평이 없습니다. 첫 번째 주인공이 되어보세요!</p>
                  </div>
                ) : (
                  <>
                    {sortedReviews.slice((reviewPage - 1) * reviewsPerPage, reviewPage * reviewsPerPage).map((review) => (
                      <ReviewCard 
                        key={review.id} 
                        review={review} 
                        allReviews={reviews}
                        allCardComments={allCardComments}
                        accentColor={currentAccent} 
                        buttonColor={currentButton} 
                        onDelete={() => handleDeleteReview(review)}
                        onEdit={async () => {
                          if (!isAdmin) {
                            const pwd = await customPrompt("수정하려면 비밀번호를 입력하세요:");
                            if (pwd === null) return;
                            if (pwd !== review.password) {
                              await customAlert("비밀번호가 일치하지 않습니다.");
                              return;
                            }
                          }
                          setEditingReviewId(review.id);
                          setEditReviewForm({ ...review, password: '' });
                        }}
                        onLike={handleLikeReview}
                        isAdmin={isAdmin}
                        userIp={userIp}
                        visitorId={visitorId}
                        user={user}
                        onZoom={(urls, index) => setGlobalLightboxData({ urls, index })}
                        bannedIps={bannedIps}
                        onBanIp={handleBanIp}
                      />
                    ))}
                    
                    {reviews.length > reviewsPerPage && (
                      <div className="flex items-center justify-center gap-4 mt-12">
                        <button 
                          onClick={() => setReviewPage(prev => Math.max(1, prev - 1))}
                          disabled={reviewPage === 1}
                          className="p-3 rounded-xl bg-white border border-gray-200 text-gray-400 disabled:opacity-30 hover:text-gray-600 transition-all"
                        >
                          <ChevronRight className="w-5 h-5 rotate-180" />
                        </button>
                        <span className="text-sm font-bold text-gray-500">
                          {reviewPage} / {Math.ceil(reviews.length / reviewsPerPage)}
                        </span>
                        <button 
                          onClick={() => setReviewPage(prev => Math.min(Math.ceil(reviews.length / reviewsPerPage), prev + 1))}
                          disabled={reviewPage === Math.ceil(reviews.length / reviewsPerPage)}
                          className="p-3 rounded-xl bg-white border border-gray-200 text-gray-400 disabled:opacity-30 hover:text-gray-600 transition-all"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </main>

      {/* Admin Modal */}
      <AnimatePresence>
        {showAdminModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAdminModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-white border border-gray-200 rounded-3xl p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <h2 className="text-3xl font-bold mb-8 text-gray-900">{editingCardId ? '카드 정보 수정' : '새로운 카드 추가'}</h2>
              <form onSubmit={handleAddCard} className="space-y-5">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">캐릭터</label>
                    <select 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.character}
                      onChange={e => setNewCard(prev => ({ ...prev, character: e.target.value as any }))}
                    >
                      <option value="심성훈">심성훈</option>
                      <option value="이서언">이서언</option>
                      <option value="기욱">기욱</option>
                      <option value="진운">진운</option>
                      <option value="하우주">하우주</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">분류</label>
                    <select 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.category}
                      onChange={e => setNewCard(prev => ({ ...prev, category: e.target.value as any }))}
                    >
                      <option value="백야">백야</option>
                      <option value="월광">월광</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">성급</label>
                    <select 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.rarity || 5}
                      onChange={e => setNewCard(prev => ({ ...prev, rarity: Number(e.target.value) as any }))}
                    >
                      <option value="5">★5</option>
                      <option value="4">★4</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">카드명</label>
                  <input 
                    type="text" 
                    required
                    className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                    value={newCard.name}
                    onChange={e => setNewCard(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">카드 이미지</label>
                  <div className="flex gap-2 mb-2">
                    <input 
                      type="text" 
                      placeholder="이미지 URL 직접 입력" 
                      className="flex-1 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={tempImageUrl}
                      onChange={e => setTempImageUrl(e.target.value)}
                    />
                    <button 
                      type="button"
                      onClick={() => {
                        if (tempImageUrl) {
                          setNewCard(prev => ({ ...prev, imageUrls: [...(prev.imageUrls || []), tempImageUrl] }));
                          setTempImageUrl('');
                        }
                      }}
                      className="px-4 py-2 bg-gray-900 text-white rounded-xl text-sm font-bold hover:bg-gray-800 transition-colors"
                    >
                      추가
                    </button>
                  </div>
                  <div className="relative border-2 border-dashed border-gray-200 rounded-xl p-6 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors">
                    <input 
                      type="file" 
                      multiple
                      accept="image/*,video/*"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={handleImageUpload}
                      disabled={uploadingImages}
                    />
                    <UploadCloud className="w-8 h-8 text-gray-400 mb-2" />
                    <p className="text-sm text-gray-500 font-medium">
                      {uploadingImages ? `업로드 중... ${Math.round(uploadProgress || 0)}%` : "클릭하거나 이미지를 드래그하여 업로드"}
                    </p>
                    {uploadingImages && (
                      <div className="w-full max-w-[200px] h-1 bg-gray-200 rounded-full mt-2 overflow-hidden">
                        <div 
                          className="h-full bg-blue-500 transition-all duration-300" 
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    )}
                    {(newCard.imageUrls?.length || 0) > 0 && (
                      <div className="mt-4 w-full grid grid-cols-4 gap-2">
                        {newCard.imageUrls.map((url, idx) => (
                          <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 group/img">
                            <img src={url} className="w-full h-full object-cover" alt="" />
                            <button 
                              type="button"
                              onClick={() => setNewCard(prev => ({ ...prev, imageUrls: prev.imageUrls.filter((_, i) => i !== idx) }))}
                              className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">PV 링크 1 (선택)</label>
                    <input 
                      type="text" 
                      placeholder="유튜브 또는 트위터 링크"
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.pvUrl || ''}
                      onChange={e => setNewCard(prev => ({ ...prev, pvUrl: e.target.value }))}
                    />
                    {newCard.pvUrl && (
                      <div className="mt-1 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gray-100 border border-gray-200 w-fit">
                        {newCard.pvUrl.match(/(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/) ? (
                          <div className="flex items-center gap-1 text-blue-500 font-bold text-[10px]">
                            <Twitter className="w-3 h-3" /> <span>트위터</span>
                          </div>
                        ) : newCard.pvUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]+)/) ? (
                          <div className="flex items-center gap-1 text-red-600 font-bold text-[10px]">
                            <Youtube className="w-3 h-3" /> <span>유튜브</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-gray-500 truncate max-w-[200px]">{newCard.pvUrl}</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">PV 링크 2 (선택)</label>
                    <input 
                      type="text" 
                      placeholder="유튜브 또는 트위터 링크"
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.pvUrl2 || ''}
                      onChange={e => setNewCard(prev => ({ ...prev, pvUrl2: e.target.value }))}
                    />
                    {newCard.pvUrl2 && (
                      <div className="mt-1 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gray-100 border border-gray-200 w-fit">
                        {newCard.pvUrl2.match(/(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/) ? (
                          <div className="flex items-center gap-1 text-blue-500 font-bold text-[10px]">
                            <Twitter className="w-3 h-3" /> <span>트위터</span>
                          </div>
                        ) : newCard.pvUrl2.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]+)/) ? (
                          <div className="flex items-center gap-1 text-red-600 font-bold text-[10px]">
                            <Youtube className="w-3 h-3" /> <span>유튜브</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-gray-500 truncate max-w-[200px]">{newCard.pvUrl2}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">메모리 소개 영상 링크 1 (선택)</label>
                    <input 
                      type="text" 
                      placeholder="유튜브 또는 트위터 링크"
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.memoryIntroUrl || ''}
                      onChange={e => setNewCard(prev => ({ ...prev, memoryIntroUrl: e.target.value }))}
                    />
                    {newCard.memoryIntroUrl && (
                      <div className="mt-1 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gray-100 border border-gray-200 w-fit">
                        {newCard.memoryIntroUrl.match(/(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/) ? (
                          <div className="flex items-center gap-1 text-blue-500 font-bold text-[10px]">
                            <Twitter className="w-3 h-3" /> <span>트위터</span>
                          </div>
                        ) : newCard.memoryIntroUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]+)/) ? (
                          <div className="flex items-center gap-1 text-red-600 font-bold text-[10px]">
                            <Youtube className="w-3 h-3" /> <span>유튜브</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-gray-500 truncate max-w-[200px]">{newCard.memoryIntroUrl}</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">메모리 소개 영상 링크 2 (선택)</label>
                    <input 
                      type="text" 
                      placeholder="유튜브 또는 트위터 링크"
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.memoryIntroUrl2 || ''}
                      onChange={e => setNewCard(prev => ({ ...prev, memoryIntroUrl2: e.target.value }))}
                    />
                    {newCard.memoryIntroUrl2 && (
                      <div className="mt-1 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gray-100 border border-gray-200 w-fit">
                        {newCard.memoryIntroUrl2.match(/(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/) ? (
                          <div className="flex items-center gap-1 text-blue-500 font-bold text-[10px]">
                            <Twitter className="w-3 h-3" /> <span>트위터</span>
                          </div>
                        ) : newCard.memoryIntroUrl2.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]+)/) ? (
                          <div className="flex items-center gap-1 text-red-600 font-bold text-[10px]">
                            <Youtube className="w-3 h-3" /> <span>유튜브</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-gray-500 truncate max-w-[200px]">{newCard.memoryIntroUrl2}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">연결된 카드 (리뷰 공유)</label>
                  <select
                    className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                    value={newCard.linkedCardId || ''}
                    onChange={e => setNewCard(prev => ({ ...prev, linkedCardId: e.target.value || null }))}
                  >
                    <option value="">없음</option>
                    {cards.filter(c => c.id !== editingCardId).map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.character})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">출시일 (정렬용)</label>
                  <input 
                    type="date" 
                    className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-sans focus:outline-none focus:ring-2 focus:ring-gray-200"
                    value={newCard.releaseDate || ''}
                    onChange={e => setNewCard(prev => ({ ...prev, releaseDate: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">가챠 시작일</label>
                    <input 
                      type="date" 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-sans focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.gachaStartDate || ''}
                      onChange={e => setNewCard(prev => ({ ...prev, gachaStartDate: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">가챠 종료일</label>
                    <input 
                      type="date" 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-sans focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.gachaEndDate || ''}
                      onChange={e => setNewCard(prev => ({ ...prev, gachaEndDate: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">복각 시작일 (선택)</label>
                    <input 
                      type="date" 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-sans focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.rerunStartDate || ''}
                      onChange={e => setNewCard(prev => ({ ...prev, rerunStartDate: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">복각 종료일 (선택)</label>
                    <input 
                      type="date" 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-sans focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.rerunEndDate || ''}
                      onChange={e => setNewCard(prev => ({ ...prev, rerunEndDate: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">속성</label>
                    <select 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.attribute}
                      onChange={e => setNewCard(prev => ({ ...prev, attribute: e.target.value as any }))}
                    >
                      <option value="공격">공격</option>
                      <option value="방어">방어</option>
                      <option value="체력">체력</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">색상</label>
                    <select 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.color}
                      onChange={e => setNewCard(prev => ({ ...prev, color: e.target.value as any }))}
                    >
                      <option value="레드">레드</option>
                      <option value="블루">블루</option>
                      <option value="골드">골드</option>
                      <option value="그린">그린</option>
                      <option value="퍼플">퍼플</option>
                      <option value="핑크">핑크</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">유형</label>
                    <select 
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200"
                      value={newCard.type}
                      onChange={e => setNewCard(prev => ({ ...prev, type: e.target.value as any }))}
                    >
                      <option value="단독">단독</option>
                      <option value="단체">단체</option>
                      <option value="배포">배포</option>
                      <option value="상시">상시</option>
                      <option value="비밀 약속">비밀 약속</option>
                      <option value="주년 기념 배포">주년 기념 배포</option>
                      <option value="별의 나침반">별의 나침반</option>
                    </select>
                  </div>
                </div>
                <div className="pt-6 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowAdminModal(false);
                      setEditingCardId(null);
                      setNewCard({
                        character: '심성훈',
                        category: '백야',
                        type: '단독',
                        attribute: '공격',
                        color: '레드',
                        imageUrls: [],
                        rarity: 5,
                        pvUrl: '',
                        pvUrl2: '',
                        memoryIntroUrl: '',
                        memoryIntroUrl2: '',
                        releaseDate: '',
                        gachaStartDate: '',
                        gachaEndDate: '',
                        linkedCardId: null
                      });
                    }}
                    className="flex-1 py-4 border border-gray-200 rounded-xl font-bold text-gray-400 hover:bg-gray-50 transition-colors"
                  >
                    취소
                  </button>
                  <button 
                    type="submit"
                    className={cn("flex-1 py-4 text-white rounded-xl font-bold shadow-lg transition-all", currentButton)}
                  >
                    {editingCardId ? '수정 완료' : '카드 생성'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Suggestion Modal */}
      <AnimatePresence>
        {showSuggestionModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSuggestionModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[2rem] shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-6 sm:p-8 flex items-center justify-between border-b border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm bg-rose-500">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">익명 건의함</h2>
                    <p className="text-xs text-gray-500 mt-0.5">사이트 개선을 위한 의견을 남겨주세요</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowSuggestionModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar">
                <div className="bg-rose-50 border border-rose-100 rounded-2xl p-5 mb-6">
                  <p className="text-sm text-rose-800 leading-relaxed font-medium">
                    본 서비스는 비영리 목적으로 운영되는 아카이빙 공간입니다.
                    <br /><br />
                    보내주시는 의견은 사이트 개선에 소중한 밑거름이 됩니다. 다만, 운영 환경의 제약으로 인해 모든 건의사항을 즉각적으로 검토하거나 반영하기 어려운 점 양해 부탁드립니다.
                    <br /><br />
                    무분별한 비방, 욕설, 도배 등 운영 취지에 어긋나는 부적절한 게시물은 엄격히 금지되며, 발견 시 사전 고지 없이 이용 제한 조치가 취해질 수 있습니다. 성숙한 피드백 문화를 위해 협조 부탁드립니다.
                  </p>
                </div>

                <form onSubmit={handleAddSuggestion} className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">건의 내용</label>
                    <textarea
                      value={suggestionContent}
                      onChange={(e) => setSuggestionContent(e.target.value)}
                      placeholder="자유롭게 의견을 남겨주세요..."
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 min-h-[150px] resize-none"
                      required
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button 
                      type="button"
                      onClick={() => setShowSuggestionModal(false)}
                      className="flex-1 py-3 border border-gray-200 rounded-xl font-bold text-gray-500 hover:bg-gray-50 transition-colors"
                    >
                      취소
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 py-3 bg-rose-500 text-white rounded-xl font-bold shadow-md hover:bg-rose-600 transition-colors"
                    >
                      건의하기
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Rules Modal */}
      <AnimatePresence>
        {showRulesModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRulesModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[2rem] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-6 sm:p-8 flex items-center justify-between border-b border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm", currentButton)}>
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">아카이브 이용 규칙</h2>
                    <p className="text-xs text-gray-500 mt-0.5">원활한 이용을 위해 꼭 읽어주세요</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowRulesModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar space-y-8">
                <div>
                  <h3 className="text-base font-black text-gray-900 tracking-tight leading-tight mb-4 flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-gray-900 flex items-center justify-center text-white">
                      <Shield className="w-3.5 h-3.5" />
                    </div>
                    기본 이용 규칙
                  </h3>
                  <div className="space-y-4 text-sm leading-relaxed text-gray-600 font-medium bg-gray-50 p-6 rounded-2xl border border-gray-100">
                    <div className="flex gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-2 shrink-0" />
                      <p>본 아카이브는 러브앤딥스페이스 카드 감상평을 자유롭게 나누는 공간입니다.</p>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-2 shrink-0" />
                      <p>특정 캐릭터에 대한 혐오 발언이나 비하, 취향 존중을 벗어난 무분별한 비난은 엄격히 금지됩니다.</p>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-2 shrink-0" />
                      <p>유저 간의 친목 도모, 네임드화, 타 커뮤니티 언급 등 분쟁을 조장할 수 있는 행위는 엄격히 금지됩니다.</p>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0" />
                      <p className="text-red-600 font-bold">부적절한 콘텐츠 작성 및 도배 시 예고 없이 IP가 차단될 수 있습니다.</p>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-2 shrink-0" />
                      <p>스포일러가 포함된 감상평 및 댓글은 반드시 <span className="font-bold text-amber-500">스포일러 체크</span>를 해주시기 바랍니다.</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-black text-gray-900 tracking-tight leading-tight mb-4 flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-amber-500 flex items-center justify-center text-white shadow-sm shadow-amber-200">
                      <Zap className="w-3.5 h-3.5" />
                    </div>
                    서버 최적화를 위한 권장 사항
                  </h3>
                  <div className="space-y-4 text-sm leading-relaxed text-gray-600 font-medium bg-amber-50/30 p-6 rounded-2xl border border-amber-100/50">
                    <div className="flex gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
                      <p>
                        안정적인 서버 운영을 위해 유튜브, 트위터 등 <span className="text-amber-500 font-bold">URL 삽입이 가능한 미디어는 가급적 URL로 첨부</span>해 주시길 적극 권장합니다. 직접 업로드 대신 URL을 사용하시면 서버 부하를 크게 줄일 수 있습니다.
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
                      <p>
                        부득이하게 기기 내의 미디어를 직접 업로드하실 경우, 서버 과부하 방지를 위해 첨부파일 용량이 제한됩니다. <span className="text-amber-500 font-bold">(이미지 최대 3MB, 영상 최대 5MB, 감상평 당 총 20MB 이하)</span>
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
                      <p>
                        전체 서버의 미디어 저장 할당량이 한정되어 있으므로, 불필요한 중복 업로드나 지나치게 큰 파일 업로드는 자제하여 매너 있는 이용을 부탁드립니다.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="p-6 border-t border-gray-100 bg-gray-50/50">
                <button 
                  onClick={() => setShowRulesModal(false)}
                  className={cn("w-full py-4 text-white rounded-xl font-bold shadow-lg transition-all cursor-pointer", currentButton)}
                >
                  확인했습니다
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Announcement Modal */}
      <AnimatePresence>
        {showAnnouncementModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAnnouncementModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Info className="w-5 h-5 text-blue-600" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">안내사항</h2>
                </div>
                <button onClick={() => setShowAnnouncementModal(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto">
                {isAdmin && isEditingAnnouncement ? (
                  <div className="space-y-4">
                    <textarea
                      value={editAnnouncementText}
                      onChange={(e) => setEditAnnouncementText(e.target.value)}
                      className="w-full h-40 p-4 border border-gray-200 rounded-xl text-sm resize-none focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setIsEditingAnnouncement(false)} className="px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-xl">취소</button>
                      <button onClick={handleSaveAnnouncement} className="px-4 py-2 text-sm font-bold text-white bg-blue-500 hover:bg-blue-600 rounded-xl flex items-center gap-2">
                        <Save className="w-4 h-4" /> 저장
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100">
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                        {announcementText}
                      </p>
                    </div>
                    {isAdmin && (
                      <div className="flex justify-end">
                        <button onClick={() => { setEditAnnouncementText(announcementText); setIsEditingAnnouncement(true); }} className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-xl">
                          <Edit2 className="w-4 h-4" /> 수정하기
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Review Stats Modal */}
      <AnimatePresence>
        {showReviewStatsModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowReviewStatsModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-gray-100 bg-white sticky top-0 z-10 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm bg-gradient-to-br from-indigo-500 to-blue-600">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">감상평 현황</h2>
                    <p className="text-xs text-gray-500 mt-0.5">실시간 감상평 등록 및 누적 현황</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowReviewStatsModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="p-6">
                {reviewStatsLoading && !reviewStats ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-3 text-gray-400">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                    <p className="text-xs">현황을 불러오는 중입니다...</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div className="p-5 sm:p-6 rounded-3xl bg-indigo-50 border border-indigo-100 text-center flex flex-col items-center justify-center shadow-xs">
                      <p className="text-[11px] sm:text-xs font-bold text-indigo-500 uppercase tracking-wider mb-2">
                        오늘의 신규 감상평 수
                      </p>
                      <p className="text-3xl sm:text-4xl font-extrabold text-indigo-900 tracking-tight">
                        {reviewStats?.todayReviews ?? 0}
                      </p>
                    </div>

                    <div className="p-5 sm:p-6 rounded-3xl bg-blue-50 border border-blue-100 text-center flex flex-col items-center justify-center shadow-xs">
                      <p className="text-[11px] sm:text-xs font-bold text-blue-500 uppercase tracking-wider mb-2">
                        누적 감상평 수
                      </p>
                      <p className="text-3xl sm:text-4xl font-extrabold text-blue-900 tracking-tight">
                        {reviewStats?.totalReviews ?? 0}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Stats Modal */}
      <AnimatePresence>
        {showStats && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowStats(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <BarChart3 className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">관리자 패널</h2>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-2">
                      <button
                        onClick={() => setStatsTab('reviewStats')}
                        className={cn(
                          "text-sm font-bold pb-1 border-b-2 transition-colors cursor-pointer", 
                          statsTab === 'reviewStats' 
                            ? "border-indigo-600 text-indigo-600" 
                            : "border-transparent text-gray-400 hover:text-gray-600"
                        )}
                      >
                        감상평 통계
                      </button>
                      <button
                        onClick={() => setStatsTab('portfolioKpi')}
                        className={cn(
                          "text-sm font-bold pb-1 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5", 
                          statsTab === 'portfolioKpi' 
                            ? "border-indigo-600 text-indigo-600" 
                            : "border-transparent text-gray-400 hover:text-gray-600"
                        )}
                      >
                        <span>포폴용 KPI & 데이터 분석</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 font-bold border border-indigo-200">
                          HOT
                        </span>
                      </button>
                      <button
                        onClick={() => setStatsTab('bannedIps')}
                        className={cn(
                          "text-sm font-bold pb-1 border-b-2 transition-colors cursor-pointer", 
                          statsTab === 'bannedIps' 
                            ? "border-indigo-600 text-indigo-600" 
                            : "border-transparent text-gray-400 hover:text-gray-600"
                        )}
                      >
                        차단된 IP 관리
                      </button>
                      <button
                        onClick={() => setStatsTab('suggestions')}
                        className={cn(
                          "text-sm font-bold pb-1 border-b-2 transition-colors cursor-pointer", 
                          statsTab === 'suggestions' 
                            ? "border-indigo-600 text-indigo-600" 
                            : "border-transparent text-gray-400 hover:text-gray-600"
                        )}
                      >
                        건의사항
                      </button>
                      <button
                        onClick={() => setStatsTab('migration')}
                        className={cn(
                          "text-sm font-bold pb-1 border-b-2 transition-colors cursor-pointer", 
                          statsTab === 'migration' 
                            ? "border-rose-600 text-rose-600" 
                            : "border-transparent text-gray-400 hover:text-gray-600"
                        )}
                      >
                        데이터 마이그레이션
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setShowStats(false)}
                    className="p-3 hover:bg-gray-100 rounded-2xl transition-colors text-gray-400 cursor-pointer"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar space-y-8">
                {statsTab === 'reviewStats' ? (
                  <>
                    {/* Summary Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <div className="p-6 rounded-3xl bg-indigo-50 border border-indigo-100 text-center shadow-xs">
                        <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1">오늘의 신규 감상평 수</p>
                        <p className="text-3xl font-bold text-indigo-900">{adminStats.todayReviews}</p>
                      </div>
                      <div className="p-6 rounded-3xl bg-blue-50 border border-blue-100 text-center shadow-xs">
                        <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">누적 감상평 수</p>
                        <p className="text-3xl font-bold text-blue-900">{adminStats.totalReviews}</p>
                      </div>
                      <div className="p-6 rounded-3xl bg-emerald-50 border border-emerald-100 text-center shadow-xs">
                        <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">오늘의 신규 댓글</p>
                        <p className="text-3xl font-bold text-emerald-900">{adminStats.todayComments}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-6 rounded-3xl bg-amber-50 border border-amber-100 shadow-xs">
                        <p className="text-sm font-bold text-amber-500 uppercase tracking-widest mb-3 flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5 fill-amber-400" /> 베스트 감상평 (Top 5)
                        </p>
                        <div className="space-y-3">
                          {adminStats.bestReviews.length > 0 ? adminStats.bestReviews.map((r, i) => (
                            <div key={i} className="text-sm leading-relaxed">
                              <p className="font-medium text-amber-900 truncate">{r.content}</p>
                              <p className="text-amber-600/70 flex justify-between text-xs mt-1">
                                <span>{r.author}</span>
                                <span 
                                  className="truncate ml-2 italic cursor-pointer hover:underline"
                                  onClick={() => {
                                    const card = cards.find(c => c.id === r.cardId);
                                    if (card) {
                                      handleSelectCard(card);
                                      setShowStats(false);
                                    }
                                  }}
                                >
                                  @{cards.find(c => c.id === r.cardId)?.character} | {r.cardName}
                                </span>
                              </p>
                            </div>
                          )) : <p className="text-sm text-amber-400">데이터 없음</p>}
                        </div>
                      </div>

                      <div className="p-6 rounded-3xl bg-rose-50 border border-rose-100 shadow-xs">
                        <p className="text-sm font-bold text-rose-500 uppercase tracking-widest mb-3 flex items-center gap-1">
                          <MessageCircle className="w-3.5 h-3.5" /> HOT 감상평 (Top 5)
                        </p>
                        <div className="space-y-3">
                          {adminStats.hotReviews.length > 0 ? adminStats.hotReviews.map((r, i) => (
                            <div key={i} className="text-sm leading-relaxed">
                              <p className="font-medium text-rose-900 truncate">{r.content}</p>
                              <p className="text-rose-600/70 flex justify-between text-xs mt-1">
                                <span>{r.author}</span>
                                <span 
                                  className="truncate ml-2 italic cursor-pointer hover:underline"
                                  onClick={() => {
                                    const card = cards.find(c => c.id === r.cardId);
                                    if (card) {
                                      handleSelectCard(card);
                                      setShowStats(false);
                                    }
                                  }}
                                >
                                  @{cards.find(c => c.id === r.cardId)?.character} | {r.cardName}
                                </span>
                              </p>
                            </div>
                          )) : <p className="text-sm text-rose-400">데이터 없음</p>}
                        </div>
                      </div>

                      <div className="p-6 rounded-3xl bg-purple-50 border border-purple-100 shadow-xs">
                        <p className="text-sm font-bold text-purple-500 uppercase tracking-widest mb-3 flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-purple-400 text-purple-400" /> 가장 사랑받는 카드 (Top 5)
                        </p>
                        <div className="space-y-3">
                          {adminStats.mostLovedCards.length > 0 ? adminStats.mostLovedCards.map((c, i) => (
                            <div key={i} className="flex items-center justify-between text-sm">
                              <span 
                                className="font-medium text-purple-900 truncate mr-2 cursor-pointer hover:underline"
                                onClick={() => {
                                  const card = cards.find(card => card.id === c.cardId);
                                  if (card) {
                                    handleSelectCard(card);
                                    setShowStats(false);
                                  }
                                }}
                              >
                                {cards.find(card => card.id === c.cardId)?.character} | {c.name}
                              </span>
                              <div className="flex items-center gap-1 bg-white/70 px-2 py-0.5 rounded-full border border-purple-100 shrink-0">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                <span className="text-purple-700 font-bold">{c.avg.toFixed(1)}</span>
                              </div>
                            </div>
                          )) : <p className="text-sm text-purple-400">데이터 없음</p>}
                        </div>
                      </div>
                    </div>

                    {adminStats.characterStats.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-bold text-gray-800 px-1">캐릭터별 감상평 상세 지표</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {adminStats.characterStats.map((charStat, idx) => (
                            <div key={idx} className="p-6 rounded-3xl bg-gray-50 border border-gray-100 space-y-5 shadow-xs">
                              <h4 className="font-bold text-gray-900 text-lg border-b border-gray-200 pb-2">{charStat.character}</h4>
                              
                              <div>
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">자주 등장하는 단어 TOP 10</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {charStat.topWords.length > 0 ? charStat.topWords.map((word, i) => (
                                    <span key={i} className="px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-700">
                                      #{word}
                                    </span>
                                  )) : <span className="text-sm text-gray-400">데이터 없음</span>}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">평균 평점 순 인기 카드</p>
                                  <ul className="space-y-1.5 text-xs">
                                    {charStat.topRatedCards.map((card, i) => (
                                      <li key={i} className="font-medium text-gray-700 truncate">
                                        {i + 1}. <span 
                                          className="cursor-pointer hover:underline text-gray-900"
                                          onClick={() => {
                                            const c = cards.find(c => c.id === card.cardId);
                                            if (c) {
                                              handleSelectCard(c);
                                              setShowStats(false);
                                            }
                                          }}
                                        >{card.text}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                                <div>
                                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">감상평 개수 순 인기 카드</p>
                                  <ul className="space-y-1.5 text-xs">
                                    {charStat.topReviewedCards.map((card, i) => (
                                      <li key={i} className="font-medium text-gray-700 truncate">
                                        {i + 1}. <span 
                                          className="cursor-pointer hover:underline text-gray-900"
                                          onClick={() => {
                                            const c = cards.find(c => c.id === card.cardId);
                                            if (c) {
                                              handleSelectCard(c);
                                              setShowStats(false);
                                            }
                                          }}
                                        >{card.text}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>

                              <div className="pt-2 border-t border-gray-200 flex items-center justify-between text-xs">
                                <span className="font-bold text-gray-400">최다 좋아요 감상평 카드</span>
                                <span 
                                  className="font-bold text-indigo-600 cursor-pointer hover:underline truncate max-w-[200px]"
                                  onClick={() => {
                                    if (charStat.highestLikedCard) {
                                      const c = cards.find(c => c.id === charStat.highestLikedCard?.cardId);
                                      if (c) {
                                        handleSelectCard(c);
                                        setShowStats(false);
                                      }
                                    }
                                  }}
                                >
                                  {charStat.highestLikedCard ? charStat.highestLikedCard.name : '-'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : statsTab === 'portfolioKpi' ? (
                  /* ========================================================= */
                  /*  포폴용 KPI & 커뮤니티 데이터 분석 탭 (Clean White Theme)  */
                  /* ========================================================= */
                  <div className="space-y-7">
                    {/* 상단 헤더 & 원클릭 복사 배너 */}
                    <div className="p-6 sm:p-7 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-6">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-2xs">
                            <Trophy className="w-5 h-5 text-indigo-600" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-lg font-bold text-gray-900 tracking-tight">포트폴리오 핵심 성과 지표 & 데이터 분석</h3>
                              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold border border-indigo-200">
                                Portfolio & Analytics
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5">
                              실제 사용자 활동 로그에서 집계된 데이터로, 기획·운영·PM 포트폴리오 및 사용자 행동 분석에 즉시 활용할 수 있습니다.
                            </p>
                          </div>
                        </div>

                        {/* 포트폴리오 요약 복사 버튼 */}
                        <button
                          onClick={() => {
                            const p = adminStats.portfolio;
                            const ip = p.ipAnalytics;
                            const tr = p.trafficStats;
                            const topChars = p.characterBreakdown.slice(0, 3).map(c => `${c.character}(${c.pct.toFixed(1)}%)`).join(', ');
                            const text = `[러브앤딥스페이스 아카이브 — 마케팅/서비스 운영 성과 요약]
1. 총 누적 상호작용(Total Engagements): ${p.totalEngagements.toLocaleString()}건 달성 (감상평 ${adminStats.totalReviews}건 · 댓글 ${p.totalComments}건 · 공감 ${p.totalLikes}건 / 감상평 1건당 평균 반응 ${p.engagementMultiplier.toFixed(1)}회)
2. IP 기준 다중 카드 재작성률(리텐션): ${ip.multiCardRepeatRate.toFixed(1)}% (고유 IP ${ip.uniqueIpCount}개 중 ${ip.multiCardIpCount}개가 서로 다른 2개 이상 카드에 연속 참여 · IP당 평균 ${ip.avgCardsPerIp.toFixed(2)}종 카드 탐색, 최다 ${ip.maxCardsPerIp}종 기록)
3. 아카이브 콘텐츠 활성화율(커버리지): ${p.cardCoveragePct.toFixed(1)}% (전체 카드 ${p.totalCardsCount}종 중 ${p.activeCardsCount}종에서 자발적 리뷰 생성)
4. 고관여 UGC & 2차 대화 전환율: 정성 리뷰 비율 ${p.inDepthRatio.toFixed(1)}% (평균 ${p.avgReviewLength}자, 장문 100자+ ${p.longReviewRatio.toFixed(1)}%) · 스레드(댓글) 대화 전환율 ${p.discussionConversionRate.toFixed(1)}%
5. 트래픽 및 바이럴 탄력성: ${tr.hasData ? `누적 페이지뷰 ${tr.totalPageViews.toLocaleString()}회 · 평시(중앙값 ${tr.medianDailyVisits}명) 대비 바이럴 피크 시 최대 ${tr.viralSpikeMultiplier.toFixed(1)}배(${tr.peakDailyVisits}명) 유입` : `최고 활동 피크일 ${p.peakDay ? `${p.peakDay.date} (${p.peakDay.count}건)` : '집계 중'}`}
6. 주요 참여 캐릭터 분포: ${topChars || '전체'}`;

                            navigator.clipboard.writeText(text);
                            setCopiedPortfolioSummary(true);
                            setTimeout(() => setCopiedPortfolioSummary(false), 2500);
                          }}
                          className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 active:scale-95 transition-all text-xs font-bold border border-gray-200 cursor-pointer text-gray-700 hover:text-gray-900 shadow-2xs"
                        >
                          {copiedPortfolioSummary ? (
                            <>
                              <Check className="w-4 h-4 text-emerald-600" />
                              <span className="text-emerald-700 font-bold">포폴 요약문 복사됨!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4 text-indigo-600" />
                              <span>마케팅 포폴용 성과 문구 복사</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* 4 Marketing & Service KPI Cards (Clean White Base) */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                        {/* 1. Total Engagements */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-200/80 hover:border-amber-300 transition-all shadow-xs flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-gray-500">총 누적 상호작용</span>
                              <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center text-amber-500">
                                <Flame className="w-4 h-4" />
                              </div>
                            </div>
                            <p className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                              {adminStats.portfolio.totalEngagements.toLocaleString()}
                              <span className="text-sm font-bold text-amber-600 ml-1">회</span>
                            </p>
                            <p className="text-[11px] text-gray-500 mt-1 truncate">
                              리뷰 {adminStats.totalReviews} · 댓글 {adminStats.portfolio.totalComments} · 공감 {adminStats.portfolio.totalLikes}
                            </p>
                          </div>
                          <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center gap-1 text-[11px] text-amber-700 font-bold">
                            <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                            <span>리뷰 1건당 평균 반응 {adminStats.portfolio.engagementMultiplier.toFixed(1)}회</span>
                          </div>
                        </div>

                        {/* 2. IP-Based Cross-Card Repeat Rate */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-200/80 hover:border-emerald-300 transition-all shadow-xs flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-gray-500">IP 다중 카드 재작성률</span>
                              <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                                <Repeat className="w-4 h-4" />
                              </div>
                            </div>
                            <p className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                              {adminStats.portfolio.ipAnalytics.multiCardRepeatRate.toFixed(1)}
                              <span className="text-sm font-bold text-emerald-600 ml-1">%</span>
                            </p>
                            <p className="text-[11px] text-gray-500 mt-1 truncate">
                              고유 IP {adminStats.portfolio.ipAnalytics.uniqueIpCount}개 중 {adminStats.portfolio.ipAnalytics.multiCardIpCount}개 다중 카드 참여
                            </p>
                          </div>
                          <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center gap-1 text-[11px] text-emerald-700 font-bold">
                            <TrendingUp className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                            <span>IP당 평균 {adminStats.portfolio.ipAnalytics.avgCardsPerIp.toFixed(2)}종 카드 탐색</span>
                          </div>
                        </div>

                        {/* 3. High Engagement UGC & Thread Discussion Rate */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-sky-200/80 hover:border-sky-300 transition-all shadow-xs flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-gray-500">고관여 UGC & 대화 전환</span>
                              <div className="w-7 h-7 rounded-lg bg-sky-50 flex items-center justify-center text-sky-600">
                                <Award className="w-4 h-4" />
                              </div>
                            </div>
                            <p className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                              {adminStats.portfolio.inDepthRatio.toFixed(1)}
                              <span className="text-sm font-bold text-sky-600 ml-1">%</span>
                            </p>
                            <p className="text-[11px] text-gray-500 mt-1 truncate">
                              평균 {adminStats.portfolio.avgReviewLength}자 · 장문(100자+) {adminStats.portfolio.longReviewRatio.toFixed(1)}%
                            </p>
                          </div>
                          <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center gap-1 text-[11px] text-sky-700 font-bold">
                            <MessageCircle className="w-3.5 h-3.5 shrink-0 text-sky-600" />
                            <span>스레드(댓글) 대화 전환율 {adminStats.portfolio.discussionConversionRate.toFixed(1)}%</span>
                          </div>
                        </div>

                        {/* 4. Archive Card Coverage & Viral Traffic */}
                        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-purple-200/80 hover:border-purple-300 transition-all shadow-xs flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-gray-500">카드 활성화 커버리지</span>
                              <div className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                                <Layers className="w-4 h-4" />
                              </div>
                            </div>
                            <p className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                              {adminStats.portfolio.cardCoveragePct.toFixed(1)}
                              <span className="text-sm font-bold text-purple-600 ml-1">%</span>
                            </p>
                            <p className="text-[11px] text-gray-500 mt-1 truncate">
                              전체 {adminStats.portfolio.totalCardsCount}종 카드 중 {adminStats.portfolio.activeCardsCount}종 리뷰 보유
                            </p>
                          </div>
                          <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center gap-1 text-[11px] text-purple-700 font-bold">
                            <Share2 className="w-3.5 h-3.5 shrink-0 text-purple-500" />
                            <span>
                              {adminStats.portfolio.trafficStats.hasData && adminStats.portfolio.trafficStats.viralSpikeMultiplier > 0
                                ? `바이럴 시 평시 대비 ${adminStats.portfolio.trafficStats.viralSpikeMultiplier.toFixed(1)}배 유입`
                                : `유저 1명당 평균 ${adminStats.portfolio.ipAnalytics.avgReviewsPerIp.toFixed(2)}건 작성`}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* --- [신규] 동일 IP 기반 다중 카드 재작성 & 리텐션 분석 --- */}
                    <div className="p-6 sm:p-7 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Shield className="w-5 h-5 text-emerald-600" />
                            <h3 className="text-base font-bold text-gray-900">동일 IP 기반 다중 카드 재작성 & 탐색 깊이 분석</h3>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                              IP 리텐션 검증
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            브라우저 쿠키(visitorId)가 아닌 실제 수집된 IP를 기준으로 동일 유저가 여러 카드에 걸쳐 몇 번이나 재참여했는지 분석합니다.
                          </p>
                        </div>

                        <button
                          onClick={() => setMaskPortfolioIp(prev => !prev)}
                          className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 text-xs font-bold text-gray-600 cursor-pointer self-start sm:self-auto"
                        >
                          {maskPortfolioIp ? <EyeOff className="w-3.5 h-3.5 text-gray-500" /> : <Eye className="w-3.5 h-3.5 text-indigo-600" />}
                          <span>{maskPortfolioIp ? 'IP 가리기 ON (포폴 캡처용)' : '전체 IP 표시 중'}</span>
                        </button>
                      </div>

                      {/* IP Summary Metrics Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                          <p className="text-[11px] font-bold text-gray-400">IP 추적 가능 감상평 / 고유 IP</p>
                          <p className="text-xl font-black text-gray-900 mt-1">
                            {adminStats.portfolio.ipAnalytics.ipTrackedReviewsCount}건
                            <span className="text-xs font-bold text-indigo-600 ml-1.5">({adminStats.portfolio.ipAnalytics.uniqueIpCount}명)</span>
                          </p>
                        </div>
                        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                          <p className="text-[11px] font-bold text-emerald-700">2개 이상 다른 카드 작성 IP</p>
                          <p className="text-xl font-black text-emerald-900 mt-1">
                            {adminStats.portfolio.ipAnalytics.multiCardIpCount}명
                            <span className="text-xs font-bold text-emerald-700 ml-1.5">({adminStats.portfolio.ipAnalytics.multiCardRepeatRate.toFixed(1)}%)</span>
                          </p>
                        </div>
                        <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100">
                          <p className="text-[11px] font-bold text-blue-700">총 2건 이상 재작성 IP (동일카드 포함)</p>
                          <p className="text-xl font-black text-blue-900 mt-1">
                            {adminStats.portfolio.ipAnalytics.repeatReviewIpCount}명
                            <span className="text-xs font-bold text-blue-700 ml-1.5">({adminStats.portfolio.ipAnalytics.repeatReviewIpRate.toFixed(1)}%)</span>
                          </p>
                        </div>
                        <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-100">
                          <p className="text-[11px] font-bold text-purple-700">댓글 포함 통합 다중 카드 IP 비율</p>
                          <p className="text-xl font-black text-purple-900 mt-1">
                            {adminStats.portfolio.ipAnalytics.multiCardActiveRate.toFixed(1)}%
                            <span className="text-xs font-bold text-purple-700 ml-1.5">({adminStats.portfolio.ipAnalytics.multiCardActiveIps}/{adminStats.portfolio.ipAnalytics.totalUniqueActiveIps}명)</span>
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* IP당 참여 카드 수 세그먼트 분포 */}
                        <div className="p-5 rounded-2xl bg-gray-50/70 border border-gray-100 space-y-3.5">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-gray-800">동일 IP당 작성한 서로 다른 카드 수 분포</h4>
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                              최대 {adminStats.portfolio.ipAnalytics.maxCardsPerIp}개 카드 참여
                            </span>
                          </div>
                          <div className="space-y-2.5">
                            {adminStats.portfolio.ipAnalytics.segments.map((seg, i) => (
                              <div key={i} className="space-y-1 text-xs">
                                <div className="flex justify-between font-medium text-gray-700">
                                  <span>{seg.label}</span>
                                  <span className="font-bold text-gray-900">{seg.count} IP ({seg.pct.toFixed(1)}%)</span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-gray-200/70 overflow-hidden">
                                  <div
                                    className={cn(
                                      "h-full rounded-full transition-all duration-500",
                                      i === 0 ? "bg-gray-400" : i === 1 ? "bg-sky-500" : i === 2 ? "bg-indigo-500" : "bg-emerald-500"
                                    )}
                                    style={{ width: `${seg.pct}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* 다중 카드 최다 기여 IP Top 5 */}
                        <div className="p-5 rounded-2xl bg-gray-50/70 border border-gray-100 space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-gray-800">다중 카드 최다 참여 IP TOP 5 (리뷰+댓글 통합)</h4>
                            <span className="text-[11px] text-gray-400">리텐션 핵심 유저군</span>
                          </div>
                          {adminStats.portfolio.ipAnalytics.topContributors.length > 0 ? (
                            <div className="space-y-2">
                              {adminStats.portfolio.ipAnalytics.topContributors.map((item, idx) => {
                                const displayIp = maskPortfolioIp
                                  ? item.ip.split('.').map((part, pIdx) => (pIdx >= 2 ? '***' : part)).join('.')
                                  : item.ip;
                                return (
                                  <div key={idx} className="flex items-center justify-between bg-white px-3.5 py-2.5 rounded-xl border border-gray-100 text-xs">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className={cn(
                                        "w-5 h-5 rounded-full flex items-center justify-center font-black text-[10px] shrink-0",
                                        idx === 0 ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-600"
                                      )}>
                                        {idx + 1}
                                      </span>
                                      <span className="font-mono font-bold text-gray-800 truncate">{displayIp}</span>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold border border-emerald-100">
                                        {item.distinctCardCount}종 카드
                                      </span>
                                      <span className="text-gray-500 font-medium">
                                        리뷰 {item.totalReviewCount} · 댓글 {item.totalCommentCount}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-xs text-gray-400 py-6 text-center">IP 기록 데이터가 아직 충분하지 않습니다.</p>
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] text-gray-500 leading-relaxed">
                        💡 마케팅 포폴 해석 팁: 트위터 바이럴로 일회성 방문자가 몰리는 구조임에도, 전체 작성 IP의 <strong>{adminStats.portfolio.ipAnalytics.multiCardRepeatRate.toFixed(1)}%</strong>가 서로 다른 2종 이상의 카드 페이지까지 이동해 연속 작성했다는 점은 <strong>'정보 구조 설계가 유입 유저의 다중 탐색과 재참여를 끌어냈다'</strong>는 강력한 증거가 됩니다.
                      </p>
                    </div>

                    {/* --- [신규] 유입 채널 & 바이럴 스파이크 탄력성 분석 (Marketing Funnel) --- */}
                    {adminStats.portfolio.trafficStats.hasData && (
                      <div className="p-6 sm:p-7 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <Globe className="w-5 h-5 text-indigo-600" />
                              <h3 className="text-base font-bold text-gray-900">유입 채널 & 바이럴 스파이크 탄력성 (사이트 자체 트래픽)</h3>
                              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold border border-indigo-200">
                                최근 {adminStats.portfolio.trafficStats.trackedDays}일 집계
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              평시 트래픽과 트위터 바이럴 시 스파이크 규모, 유입 경로, 기기 환경을 마케팅 퍼널 관점으로 요약합니다.
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                            <p className="text-[11px] font-bold text-indigo-600">누적 페이지뷰 (PV)</p>
                            <p className="text-xl font-black text-indigo-950 mt-1">
                              {adminStats.portfolio.trafficStats.totalPageViews.toLocaleString()}회
                            </p>
                            <p className="text-[11px] text-indigo-700/80 mt-0.5">
                              방문 세션 {adminStats.portfolio.trafficStats.totalVisits.toLocaleString()}회
                            </p>
                          </div>
                          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-100">
                            <p className="text-[11px] font-bold text-amber-700">평시 일 방문(중앙값) vs 피크</p>
                            <p className="text-xl font-black text-amber-950 mt-1">
                              {adminStats.portfolio.trafficStats.medianDailyVisits}명 → {adminStats.portfolio.trafficStats.peakDailyVisits}명
                            </p>
                            <p className="text-[11px] text-amber-700 mt-0.5 font-bold">
                              바이럴 시 평시 대비 {adminStats.portfolio.trafficStats.viralSpikeMultiplier.toFixed(1)}배 폭증
                            </p>
                          </div>
                          <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-100">
                            <p className="text-[11px] font-bold text-sky-700">접속 디바이스 비중</p>
                            <p className="text-xl font-black text-sky-950 mt-1">
                              모바일 {adminStats.portfolio.trafficStats.mobilePct.toFixed(1)}%
                            </p>
                            <p className="text-[11px] text-sky-700 mt-0.5">
                              PC 데스크톱 {adminStats.portfolio.trafficStats.desktopPct.toFixed(1)}%
                            </p>
                          </div>
                          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                            <p className="text-[11px] font-bold text-gray-500">최고 트래픽 기록일</p>
                            <p className="text-xl font-black text-gray-900 mt-1">
                              {adminStats.portfolio.trafficStats.peakTrafficDate || '-'}
                            </p>
                            <p className="text-[11px] text-gray-500 mt-0.5">
                              일 순방문자 {adminStats.portfolio.trafficStats.peakDailyVisits}명
                            </p>
                          </div>
                        </div>

                        {adminStats.portfolio.trafficStats.referrers.length > 0 && (
                          <div className="p-5 rounded-2xl bg-gray-50/70 border border-gray-100 space-y-3">
                            <h4 className="text-xs font-bold text-gray-800">주요 유입 채널 분포 (Referrer)</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {adminStats.portfolio.trafficStats.referrers.map((ref, idx) => (
                                <div key={idx} className="space-y-1 text-xs">
                                  <div className="flex justify-between font-medium text-gray-700">
                                    <span>{ref.label}</span>
                                    <span className="font-bold text-gray-900">{ref.count.toLocaleString()}건 ({ref.pct.toFixed(1)}%)</span>
                                  </div>
                                  <div className="w-full h-2 rounded-full bg-gray-200/70 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-indigo-500"
                                      style={{ width: `${ref.pct}%` }}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* --- 일별 활동량 추이 그래프 (Activity Growth Timeline) --- */}
                    <div className="p-6 sm:p-7 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                              <TrendingUp className="w-5 h-5 text-indigo-600" />
                              일별 활동량 추이 그래프
                            </h3>
                            {adminStats.portfolio.peakDay && (
                              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1">
                                <Flame className="w-3 h-3 text-amber-500" />
                                피크: {adminStats.portfolio.peakDay.date} ({adminStats.portfolio.peakDay.count}건)
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            특정 이벤트, 업데이트 전후의 활동량 스파이크를 입증할 수 있는 일별 시계열 차트입니다.
                          </p>
                        </div>

                        {/* 기간 토글 버튼 */}
                        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl self-start sm:self-auto text-xs font-bold">
                          {([7, 14, 30] as const).map(days => (
                            <button
                              key={days}
                              onClick={() => setStatsTrendDays(days)}
                              className={cn(
                                "px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                                statsTrendDays === days
                                  ? "bg-white text-indigo-600 shadow-xs font-black"
                                  : "text-gray-500 hover:text-gray-900"
                              )}
                            >
                              최근 {days}일
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Interactive Bar Chart */}
                      {(() => {
                        const visibleTrends = adminStats.portfolio.dailyTrends.slice(-statsTrendDays);
                        const maxVal = Math.max(...visibleTrends.map(t => t.total), 1);
                        
                        return (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs px-1">
                              <div className="flex items-center gap-3">
                                <span className="flex items-center gap-1.5 text-gray-600 font-medium">
                                  <span className="w-3 h-3 rounded-sm bg-indigo-600 inline-block" />
                                  감상평
                                </span>
                                <span className="flex items-center gap-1.5 text-gray-600 font-medium">
                                  <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
                                  댓글
                                </span>
                              </div>
                              {hoveredTrendDay ? (
                                <div className="text-xs font-bold text-indigo-900 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 animate-in fade-in">
                                  📅 {hoveredTrendDay.displayDate}: 총 {hoveredTrendDay.total}건 (리뷰 {hoveredTrendDay.reviews} · 댓글 {hoveredTrendDay.comments})
                                </div>
                              ) : (
                                <span className="text-gray-400 text-[11px]">막대에 마우스를 올리면 상세 수치가 표시됩니다</span>
                              )}
                            </div>

                            <div className="h-44 sm:h-52 w-full pt-6 pb-2 px-2 bg-gray-50/70 rounded-2xl border border-gray-100 flex items-end gap-1 sm:gap-2 overflow-x-auto">
                              {visibleTrends.map((item, idx) => {
                                const totalHeightPct = Math.max((item.total / maxVal) * 100, item.total > 0 ? 8 : 2);
                                const reviewHeightPct = item.total > 0 ? (item.reviews / item.total) * 100 : 0;
                                const isPeak = adminStats.portfolio.peakDay?.date === item.displayDate;

                                return (
                                  <div 
                                    key={idx} 
                                    className="flex-1 flex flex-col items-center h-full justify-end group min-w-[22px] relative cursor-pointer"
                                    onMouseEnter={() => setHoveredTrendDay(item)}
                                    onMouseLeave={() => setHoveredTrendDay(null)}
                                  >
                                    {item.total > 0 && (
                                      <span className={cn(
                                        "text-[10px] font-bold mb-1 transition-transform group-hover:scale-110",
                                        isPeak ? "text-amber-600 font-black" : "text-gray-600"
                                      )}>
                                        {item.total}
                                      </span>
                                    )}

                                    <div 
                                      className={cn(
                                        "w-full rounded-t-lg overflow-hidden flex flex-col justify-end transition-all duration-300 group-hover:opacity-90 group-hover:shadow-md",
                                        item.total === 0 ? "bg-gray-200/60" : isPeak ? "ring-2 ring-amber-400" : ""
                                      )}
                                      style={{ height: `${totalHeightPct}%` }}
                                    >
                                      {item.comments > 0 && (
                                        <div 
                                          className="w-full bg-emerald-500 transition-all"
                                          style={{ height: `${100 - reviewHeightPct}%` }}
                                        />
                                      )}
                                      {item.reviews > 0 && (
                                        <div 
                                          className="w-full bg-indigo-600 transition-all"
                                          style={{ height: `${reviewHeightPct}%` }}
                                        />
                                      )}
                                    </div>

                                    <span className={cn(
                                      "text-[10px] mt-2 truncate w-full text-center",
                                      isPeak ? "text-amber-600 font-black" : "text-gray-400 group-hover:text-gray-900"
                                    )}>
                                      {item.displayDate}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            <p className="text-[11px] text-gray-500 italic px-1">
                              💡 포폴 작성 팁: "신규 카드 출시 당일 일일 최대 상호작용 {maxVal}건을 달성하며 커뮤니티 트래픽을 견인했습니다"와 같이 일자별 스파이크를 서술하세요.
                            </p>
                          </div>
                        );
                      })()}
                    </div>

                    {/* --- 심층 분석 섹션 1: 24시간 활동 분포 & 요일별 활동 패턴 (2-Column) --- */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* 1. 시간대별 활동량 분포 (24-Hour Timeline) */}
                      <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-indigo-600" />
                            <h3 className="text-sm font-bold text-gray-900">시간대별 활동량 분포 (24시간)</h3>
                          </div>
                          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                            골든 타임 분석
                          </span>
                        </div>

                        {/* Peak callout badge */}
                        <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 flex items-center justify-between text-xs">
                          <span className="text-gray-600 font-medium">최다 활동 피크 시간대:</span>
                          <span className="font-extrabold text-indigo-900 flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5 text-amber-500" />
                            {adminStats.portfolio.peakHourRange}
                          </span>
                        </div>

                        {/* Hourly Bars */}
                        {(() => {
                          const maxHourVal = Math.max(...adminStats.portfolio.hourlyDistribution.map(h => h.count), 1);
                          return (
                            <div className="space-y-2">
                              <div className="h-28 flex items-end gap-1 pt-4 pb-1 px-1 bg-gray-50/80 rounded-xl border border-gray-100">
                                {adminStats.portfolio.hourlyDistribution.map((item) => {
                                  const heightPct = Math.max((item.count / maxHourVal) * 100, item.count > 0 ? 10 : 3);
                                  const isPeak = item.count === maxHourVal && item.count > 0;
                                  return (
                                    <div 
                                      key={item.hour} 
                                      className="flex-1 flex flex-col items-center justify-end h-full group relative"
                                      title={`${item.hour}시: ${item.count}건 (${item.pct.toFixed(1)}%)`}
                                    >
                                      <div 
                                        className={cn(
                                          "w-full rounded-t-sm transition-all",
                                          isPeak ? "bg-amber-500" : item.count > 0 ? "bg-indigo-500 group-hover:bg-indigo-600" : "bg-gray-200"
                                        )}
                                        style={{ height: `${heightPct}%` }}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="flex justify-between text-[10px] text-gray-400 px-1 font-medium">
                                <span>00시 (자정)</span>
                                <span>06시</span>
                                <span>12시 (정오)</span>
                                <span>18시</span>
                                <span>23시</span>
                              </div>
                            </div>
                          );
                        })()}

                        <p className="text-[11px] text-gray-500 leading-relaxed">
                          📌 운영 인사이트: 유저 참여가 가장 집중되는 피크 시간대에 공지사항 배포 및 콘텐츠를 업데이트하면 도달률과 감상평 생성 속도를 극대화할 수 있습니다.
                        </p>
                      </div>

                      {/* 2. 요일별 활동 패턴 (Day of Week) */}
                      <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Activity className="w-4 h-4 text-emerald-600" />
                            <h3 className="text-sm font-bold text-gray-900">요일별 활동 패턴 (일~토)</h3>
                          </div>
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                            주말 vs 평일
                          </span>
                        </div>

                        {/* Weekend vs Weekday Summary */}
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-100 text-center">
                            <p className="text-gray-500 font-medium">주말(토/일) 비중</p>
                            <p className="text-base font-extrabold text-purple-900 mt-0.5">
                              {adminStats.portfolio.weekendPct.toFixed(1)}%
                            </p>
                          </div>
                          <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-center">
                            <p className="text-gray-500 font-medium">평일(월~금) 비중</p>
                            <p className="text-base font-extrabold text-blue-900 mt-0.5">
                              {adminStats.portfolio.weekdayPct.toFixed(1)}%
                            </p>
                          </div>
                        </div>

                        {/* Day of week horizontal bars */}
                        <div className="space-y-2 pt-1">
                          {adminStats.portfolio.dayOfWeekDistribution.map((item) => (
                            <div key={item.day} className="flex items-center gap-2 text-xs">
                              <span className={cn(
                                "w-6 font-bold text-center",
                                item.day === '일' ? 'text-rose-500' : item.day === '토' ? 'text-blue-500' : 'text-gray-600'
                              )}>
                                {item.day}
                              </span>
                              <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                                <div 
                                  className={cn(
                                    "h-full rounded-full transition-all duration-500",
                                    item.day === '일' || item.day === '토' ? 'bg-purple-500' : 'bg-emerald-500'
                                  )}
                                  style={{ width: `${item.pct}%` }}
                                />
                              </div>
                              <span className="w-20 text-right font-medium text-gray-500 text-[11px] shrink-0">
                                {item.count}건 ({item.pct.toFixed(1)}%)
                              </span>
                            </div>
                          ))}
                        </div>

                        <p className="text-[11px] text-gray-500 leading-relaxed">
                          📌 패턴 분석: 주말 몰입형 참여와 주중 데일리 참여 비율을 분석하여 정기 점검 시간 및 이벤트 일정을 최적화할 수 있습니다.
                        </p>
                      </div>
                    </div>

                    {/* --- 심층 분석 섹션 2: 세부 평가 축 & 별점 만족도 / 텍스트 길이 & 카드 등급 (2-Column) --- */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* 1. 세부 평가 3대 축 비교 & 별점 만족도 분포도 */}
                      <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-5">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                            세부 평가 3대 축 & 별점 만족도 분포
                          </h3>
                          <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                            긍정률 {adminStats.portfolio.positiveRate.toFixed(1)}%
                          </span>
                        </div>

                        {/* 3대 축 비교 바 (스토리 vs 연출 vs 종합) */}
                        <div className="p-4 bg-gray-50/80 rounded-2xl border border-gray-100 space-y-3">
                          <p className="text-xs font-bold text-gray-600">평가 영역별 평균 점수 (5.0 만점)</p>
                          <div className="space-y-2 text-xs">
                            <div>
                              <div className="flex justify-between font-medium text-gray-700 mb-1">
                                <span>📖 스토리 & 서사 몰입도</span>
                                <span className="font-bold text-indigo-600">{adminStats.portfolio.avgStoryRating.toFixed(2)}점</span>
                              </div>
                              <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                <div 
                                  className="h-full bg-indigo-500 rounded-full"
                                  style={{ width: `${(adminStats.portfolio.avgStoryRating / 5) * 100}%` }}
                                />
                              </div>
                            </div>

                            <div>
                              <div className="flex justify-between font-medium text-gray-700 mb-1">
                                <span>🎬 연출 & 일러스트 비주얼</span>
                                <span className="font-bold text-purple-600">{adminStats.portfolio.avgDirectingRating.toFixed(2)}점</span>
                              </div>
                              <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                <div 
                                  className="h-full bg-purple-500 rounded-full"
                                  style={{ width: `${(adminStats.portfolio.avgDirectingRating / 5) * 100}%` }}
                                />
                              </div>
                            </div>

                            <div>
                              <div className="flex justify-between font-medium text-gray-700 mb-1">
                                <span>⭐ 전반적 종합 만족도</span>
                                <span className="font-bold text-amber-600">{adminStats.portfolio.overallAvgRating.toFixed(2)}점</span>
                              </div>
                              <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                <div 
                                  className="h-full bg-amber-500 rounded-full"
                                  style={{ width: `${(adminStats.portfolio.overallAvgRating / 5) * 100}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Star Rating Distribution (Round percentages cleanly to toFixed(1) with robust width) */}
                        <div className="space-y-2.5">
                          <p className="text-xs font-bold text-gray-500">별점 구간별 분포 ({adminStats.portfolio.ratedReviewsCount}건 평가 기준)</p>
                          {adminStats.portfolio.ratingDistribution.map((item) => (
                            <div key={item.star} className="flex items-center gap-3 text-xs">
                              <span className="w-9 font-bold text-gray-700 flex items-center gap-0.5 shrink-0">
                                {item.star} <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                              </span>
                              <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                                <div 
                                  className={cn(
                                    "h-full rounded-full transition-all duration-500",
                                    item.star >= 4 ? "bg-amber-400" : item.star === 3 ? "bg-blue-400" : "bg-gray-400"
                                  )}
                                  style={{ width: `${item.pct}%` }}
                                />
                              </div>
                              <span className="w-20 text-right font-medium text-gray-600 shrink-0 text-[11px]">
                                {item.count}건 ({item.pct.toFixed(1)}%)
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 2. 글자 수 구간별 분포 & 카드 등급별 반응도 */}
                      <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-5">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-sky-600" />
                            감상평 깊이 세분화 & 카드 등급별 반응
                          </h3>
                          <span className="text-xs text-sky-700 font-bold bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                            최대 {adminStats.portfolio.maxReviewLength}자 작성
                          </span>
                        </div>

                        {/* Review Length Distribution */}
                        <div className="space-y-3">
                          <p className="text-xs font-bold text-gray-600">감상평 텍스트 분량별 유저 세그먼트</p>
                          <div className="grid grid-cols-3 gap-2 text-center text-xs">
                            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                              <p className="text-[10px] font-bold text-gray-400 uppercase">단문 (&lt;30자)</p>
                              <p className="text-sm font-extrabold text-gray-800 mt-0.5">
                                {adminStats.portfolio.lengthSegments.short.count}건
                              </p>
                              <p className="text-[10px] text-gray-500">
                                {adminStats.portfolio.lengthSegments.short.pct.toFixed(1)}%
                              </p>
                            </div>
                            <div className="p-3 bg-sky-50/60 rounded-xl border border-sky-100">
                              <p className="text-[10px] font-bold text-sky-600 uppercase">중문 (30~99자)</p>
                              <p className="text-sm font-extrabold text-sky-900 mt-0.5">
                                {adminStats.portfolio.lengthSegments.medium.count}건
                              </p>
                              <p className="text-[10px] text-sky-700">
                                {adminStats.portfolio.lengthSegments.medium.pct.toFixed(1)}%
                              </p>
                            </div>
                            <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100">
                              <p className="text-[10px] font-bold text-indigo-600 uppercase">장문 (100자+)</p>
                              <p className="text-sm font-extrabold text-indigo-900 mt-0.5">
                                {adminStats.portfolio.lengthSegments.long.count}건
                              </p>
                              <p className="text-[10px] text-indigo-700">
                                {adminStats.portfolio.lengthSegments.long.pct.toFixed(1)}%
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Card Rarity Performance (SSR vs SR) */}
                        <div className="pt-2 border-t border-gray-100 space-y-3">
                          <p className="text-xs font-bold text-gray-600">카드 등급별 감상평 반응도</p>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200">
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-bold text-amber-900">SSR (5성 카드)</span>
                                <span className="text-[10px] font-bold text-amber-700">{adminStats.portfolio.rarityStats.ssr.count}종 보유</span>
                              </div>
                              <p className="text-lg font-black text-amber-900">
                                {adminStats.portfolio.rarityStats.ssr.reviews}
                                <span className="text-xs font-normal text-amber-700 ml-1">건 작성</span>
                              </p>
                              <p className="text-[11px] text-amber-700 mt-0.5 flex items-center gap-1 font-medium">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                평균 평점: {adminStats.portfolio.rarityStats.ssr.avgRating.toFixed(2)}점
                              </p>
                            </div>

                            <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-200">
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-bold text-purple-900">SR (4성 카드)</span>
                                <span className="text-[10px] font-bold text-purple-700">{adminStats.portfolio.rarityStats.sr.count}종 보유</span>
                              </div>
                              <p className="text-lg font-black text-purple-900">
                                {adminStats.portfolio.rarityStats.sr.reviews}
                                <span className="text-xs font-normal text-purple-700 ml-1">건 작성</span>
                              </p>
                              <p className="text-[11px] text-purple-700 mt-0.5 flex items-center gap-1 font-medium">
                                <Star className="w-3 h-3 fill-purple-400 text-purple-400" />
                                평균 평점: {adminStats.portfolio.rarityStats.sr.avgRating.toFixed(2)}점
                              </p>
                            </div>
                          </div>
                        </div>

                        <p className="text-[11px] text-gray-500 leading-relaxed">
                          📌 분석 인사이트: 장문 심층 후기 비율이 {adminStats.portfolio.longReviewRatio.toFixed(1)}%로 매우 높아, 커뮤니티가 단순 평점 집계가 아닌 팬덤의 서사 토론장으로 기능하고 있음을 증명합니다.
                        </p>
                      </div>
                    </div>

                    {/* --- 심층 분석 섹션 3: 캐릭터별 심층 성과 비교 매트릭스 (Full-Width Table) --- */}
                    <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Users className="w-5 h-5 text-purple-600" />
                          <h3 className="text-base font-bold text-gray-900">캐릭터별 심층 성과 비교 매트릭스</h3>
                        </div>
                        <span className="text-xs text-gray-500">
                          카드당 리뷰 밀도 = 총 리뷰 수 / 캐릭터 카드 수
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                            <tr>
                              <th className="px-4 py-3 font-bold rounded-l-xl">캐릭터</th>
                              <th className="px-4 py-3 font-bold text-center">보유 카드</th>
                              <th className="px-4 py-3 font-bold text-center">감상평 수 (점유율)</th>
                              <th className="px-4 py-3 font-bold text-center">카드당 리뷰 밀도</th>
                              <th className="px-4 py-3 font-bold text-center">공감 & 댓글</th>
                              <th className="px-4 py-3 font-bold text-center">평균 평점</th>
                              <th className="px-4 py-3 font-bold rounded-r-xl">점유율 시각화</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {adminStats.portfolio.characterBreakdown.map((item, idx) => (
                              <tr key={idx} className="hover:bg-gray-50/80 transition-colors">
                                <td className="px-4 py-3.5 font-bold text-gray-900">
                                  {item.character}
                                </td>
                                <td className="px-4 py-3.5 text-center text-gray-600 font-medium">
                                  {item.cardCount}장
                                </td>
                                <td className="px-4 py-3.5 text-center font-bold text-indigo-900">
                                  {item.reviewCount}건 ({item.pct.toFixed(1)}%)
                                </td>
                                <td className="px-4 py-3.5 text-center font-bold text-emerald-700">
                                  {item.density.toFixed(1)}건 / 장
                                </td>
                                <td className="px-4 py-3.5 text-center text-gray-600">
                                  공감 {item.totalLikes} · 댓글 {item.totalComments}
                                </td>
                                <td className="px-4 py-3.5 text-center font-bold text-amber-600">
                                  ★ {item.avgRating.toFixed(2)}
                                </td>
                                <td className="px-4 py-3.5 w-36">
                                  <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                                    <div 
                                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
                                      style={{ width: `${item.pct}%` }}
                                    />
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <p className="text-[11px] text-gray-400 italic pt-1">
                        💡 해석 가이드: '카드당 리뷰 밀도'가 높은 캐릭터일수록 유저 1명이 카드를 감상한 후 리뷰를 남기는 전환율(Conversion Rate)이 높은 팬덤입니다.
                      </p>
                    </div>
                  </div>
                ) : statsTab === 'bannedIps' ? (
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-gray-800 px-2">차단된 IP 목록 ({bannedIps.length})</h3>
                    {bannedIps.length === 0 ? (
                      <div className="p-8 text-center bg-gray-50 rounded-3xl border border-gray-100">
                        <p className="text-gray-500 font-medium">현재 차단된 IP가 없습니다.</p>
                      </div>
                    ) : (
                      <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                              <th className="px-6 py-4 font-bold text-gray-500">IP 주소</th>
                              <th className="px-6 py-4 font-bold text-gray-500 text-right">관리</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {bannedIps.map((ip) => (
                              <tr key={ip} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 font-medium text-gray-900">{ip}</td>
                                <td className="px-6 py-4 text-right">
                                  <button
                                    onClick={() => handleUnbanIp(ip)}
                                    className="px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-xs font-bold transition-colors"
                                  >
                                    차단 해제
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ) : statsTab === 'migration' ? (
                  <div className="space-y-6">
                    <div className="bg-rose-50 border border-rose-200 rounded-3xl p-6">
                      <h3 className="text-lg font-bold text-rose-800 mb-2 flex items-center gap-2">
                        <AlertCircle className="w-5 h-5" /> 데이터 마이그레이션 도구
                      </h3>
                      <p className="text-sm text-rose-700 leading-relaxed mb-4">
                        이 도구는 기존 데이터베이스(ai-studio-...)에 있는 카드와 감상평 데이터를 현재 연결된 기본 데이터베이스로 복사합니다.<br/>
                        <strong>주의:</strong> 기존 데이터베이스의 할당량이 초과된 상태라면 내일 오후 4시 이후에 실행해야 성공합니다.
                      </p>
                      <div className="flex flex-col gap-3">
                        <button
                          onClick={handleMigration}
                          disabled={migrationStatus.includes('중...')}
                          className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-sm transition-colors disabled:opacity-50"
                        >
                          마이그레이션 시작 (기존 DB -&gt; 새 DB)
                        </button>
                        {migrationStatus && (
                          <div className="p-4 bg-white rounded-xl border border-rose-100 text-sm font-medium text-gray-800">
                            {migrationStatus}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-gray-800 px-2">건의사항 목록 ({suggestions.length})</h3>
                    {suggestions.length === 0 ? (
                      <div className="p-8 text-center bg-gray-50 rounded-3xl border border-gray-100">
                        <p className="text-gray-500 font-medium">접수된 건의사항이 없습니다.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {suggestions.sort((a, b) => (b.createdAt?.toMillis() || Date.now()) - (a.createdAt?.toMillis() || Date.now())).map((suggestion) => (
                          <div key={suggestion.id} className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm relative group">
                            <div className="flex justify-between items-start mb-4">
                              <div className="flex items-center gap-3">
                                <div className="text-xs text-gray-400 font-medium">
                                  {suggestion.createdAt ? suggestion.createdAt.toDate().toLocaleString() : '방금 전'}
                                </div>
                                {suggestion.ip && (
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">IP: {suggestion.ip}</span>
                                    {!bannedIps.includes(suggestion.ip) ? (
                                      <button
                                        onClick={() => handleBanIp(suggestion.ip)}
                                        className="text-[10px] font-bold text-red-500 hover:underline"
                                      >
                                        차단
                                      </button>
                                    ) : (
                                      <span className="text-[10px] font-bold text-red-500">차단됨</span>
                                    )}
                                  </div>
                                )}
                              </div>
                              <button
                                onClick={() => handleDeleteSuggestion(suggestion.id)}
                                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors opacity-0 group-hover:opacity-100"
                                title="삭제"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{suggestion.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Edit Review Modal */}
      <AnimatePresence>
        {editingReviewId && editReviewForm && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[40px] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="p-8 sm:p-10">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3">
                    <Edit className={cn("w-7 h-7", currentAccent)} />
                    감상평 수정
                  </h2>
                  <button 
                    onClick={() => {
                      setEditingReviewId(null);
                      setEditReviewForm(null);
                    }}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X className="w-6 h-6 text-gray-400" />
                  </button>
                </div>

                <form onSubmit={handleUpdateReview} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input 
                      type="text"
                      placeholder="닉네임"
                      className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
                      value={editReviewForm.nickname}
                      onChange={e => setEditReviewForm(prev => prev ? ({ ...prev, nickname: e.target.value }) : null)}
                      required
                    />
                    <input 
                      type="password"
                      autoComplete="new-password"
                      placeholder="비밀번호 (수정 시 필요)"
                      className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
                      value={editReviewForm.password}
                      onChange={e => setEditReviewForm(prev => prev ? ({ ...prev, password: e.target.value }) : null)}
                    />
                  </div>

                  {/* Ratings for Edit */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> 총평 (필수)
                        </span>
                      </label>
                      <div className="flex items-center gap-2">
                        <StarRatingInput 
                          value={editReviewForm.ratings?.overall || 0.5}
                          onChange={(val) => setEditReviewForm(prev => prev ? ({ ...prev, ratings: { ...(prev.ratings || { story: 0, directing: 0 }), overall: val } }) : null)}
                          required
                        />
                        <span className="text-sm font-bold text-amber-600 w-8 text-center">{(editReviewForm.ratings?.overall || 0.5).toFixed(1)}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-3">
                        <span className="leading-none">스토리 (선택)</span>
                        {(editReviewForm.ratings?.story || 0) > 0 && (
                          <button 
                            onClick={(e) => { e.preventDefault(); setEditReviewForm(prev => prev ? ({ ...prev, ratings: { ...(prev.ratings || { overall: 0, directing: 0 }), story: 0 } }) : null); }}
                            className="text-[9px] text-gray-400 hover:text-gray-600 underline leading-none"
                          >
                            초기화
                          </button>
                        )}
                      </label>
                      <div className="flex items-center gap-2">
                        <StarRatingInput 
                          value={editReviewForm.ratings?.story || 0}
                          onChange={(val) => setEditReviewForm(prev => prev ? ({ ...prev, ratings: { ...(prev.ratings || { overall: 0, directing: 0 }), story: val } }) : null)}
                        />
                        <span className="text-sm font-bold text-gray-500 w-8 text-center">{(editReviewForm.ratings?.story || 0) > 0 ? (editReviewForm.ratings?.story || 0).toFixed(1) : '-'}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-3">
                        <span className="leading-none">마음흔적 연출 (선택)</span>
                        {(editReviewForm.ratings?.directing || 0) > 0 && (
                          <button 
                            onClick={(e) => { e.preventDefault(); setEditReviewForm(prev => prev ? ({ ...prev, ratings: { ...(prev.ratings || { overall: 0, story: 0 }), directing: 0 } }) : null); }}
                            className="text-[9px] text-gray-400 hover:text-gray-600 underline leading-none"
                          >
                            초기화
                          </button>
                        )}
                      </label>
                      <div className="flex items-center gap-2">
                        <StarRatingInput 
                          value={editReviewForm.ratings?.directing || 0}
                          onChange={(val) => setEditReviewForm(prev => prev ? ({ ...prev, ratings: { ...(prev.ratings || { overall: 0, story: 0 }), directing: val } }) : null)}
                        />
                        <span className="text-sm font-bold text-gray-500 w-8 text-center">{(editReviewForm.ratings?.directing || 0) > 0 ? (editReviewForm.ratings?.directing || 0).toFixed(1) : '-'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">내용</label>
                    <RichTextEditor
                      id="edit-review-content"
                      placeholder="감상평을 자유롭게 남겨주세요..."
                      value={editReviewForm.content}
                      onChange={val => setEditReviewForm(prev => prev ? ({ ...prev, content: val }) : null)}
                      className="bg-gray-50 border-gray-100 min-h-[150px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">미디어 URL (이미지, 유튜브 또는 트위터 링크)</label>
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        placeholder="https://..."
                        className="flex-1 min-w-0 bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 sm:px-5 sm:py-4 text-sm focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
                        value={editReviewForm.mediaUrlInput || ''}
                        onChange={e => setEditReviewForm(prev => prev ? ({ ...prev, mediaUrlInput: e.target.value }) : null)}
                      />
                      <button 
                        type="button"
                        onClick={() => {
                          if (editReviewForm.mediaUrlInput) {
                            setEditReviewForm(prev => prev ? ({ 
                              ...prev, 
                              mediaUrls: [...prev.mediaUrls, editReviewForm.mediaUrlInput!],
                              mediaSizes: [...(prev.mediaSizes || []), 0],
                              mediaUrlInput: ''
                            }) : null);
                          }
                        }}
                        className="px-3 sm:px-6 bg-gray-100 text-gray-600 rounded-2xl hover:bg-gray-200 transition-all text-xs font-bold whitespace-nowrap min-w-[50px] sm:min-w-[70px]"
                      >
                        추가
                      </button>
                    </div>
                    {editReviewForm.mediaUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {editReviewForm.mediaUrls.map((url: string, idx: number) => {
                          const twitterMatch = url.match(/(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/);
                          const youtubeMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]+)/);
                          return (
                            <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-100 group bg-gray-50 flex items-center justify-center">
                              {twitterMatch ? (
                                <div className="flex flex-col items-center gap-1 text-blue-500">
                                  <Twitter className="w-5 h-5" />
                                  <span className="text-[8px] font-bold">트위터</span>
                                </div>
                              ) : youtubeMatch ? (
                                <div className="flex flex-col items-center gap-1 text-red-600">
                                  <Youtube className="w-5 h-5" />
                                  <span className="text-[8px] font-bold">유튜브</span>
                                </div>
                              ) : url.match(/\.(mp4|webm|ogg|mov|m4v|avi|wmv)/i) || url.includes('video') ? (
                                <video src={url} className="w-full h-full object-cover" />
                              ) : (
                                <img src={url} alt={`Preview ${idx}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              )}
                              <button 
                                type="button"
                                onClick={() => setEditReviewForm(prev => prev ? ({ 
                                  ...prev, 
                                  mediaUrls: prev.mediaUrls.filter((_: any, i: number) => i !== idx),
                                  mediaSizes: (prev.mediaSizes || []).filter((_: any, i: number) => i !== idx)
                                }) : null)}
                                className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 w-full">
                    <button 
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingReviewImage}
                      className={`flex-1 px-6 py-3 bg-gray-100 text-gray-600 text-xs font-bold rounded-2xl hover:bg-gray-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${uploadingReviewImage ? 'min-w-[120px]' : ''}`}
                    >
                      {uploadingReviewImage ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span className="whitespace-nowrap">{uploadProgress !== null ? `${Math.round(uploadProgress)}%` : '업로드 중...'}</span>
                        </>
                      ) : (
                        <>
                          <Paperclip className="w-4 h-4" />
                          미디어 추가
                        </>
                      )}
                    </button>
                    <input 
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,video/*"
                      onChange={handleEditReviewImageUpload}
                      disabled={uploadingReviewImage}
                      className="hidden"
                    />
                    <div className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gray-50 rounded-2xl border border-gray-100">
                      <input 
                        type="checkbox"
                        id="edit-spoiler"
                        checked={editReviewForm.isSpoiler}
                        onChange={e => setEditReviewForm(prev => prev ? ({ ...prev, isSpoiler: e.target.checked }) : null)}
                        className="w-4 h-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500"
                      />
                      <label htmlFor="edit-spoiler" className="text-xs font-bold text-gray-500 cursor-pointer">스포일러 포함</label>
                    </div>
                  </div>

                  <div className="w-full space-y-1.5 px-1 mt-2">
                    <div className="flex justify-between text-[10px] font-bold text-gray-400">
                      <span>첨부파일 용량 (최대 20MB)</span>
                      <span>{((editReviewForm.mediaSizes || []).reduce((a: number, b: number) => a + b, 0) / (1024 * 1024)).toFixed(1)}MB / 20MB</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full transition-all duration-300", (editReviewForm.mediaSizes || []).reduce((a: number, b: number) => a + b, 0) > 18 * 1024 * 1024 ? "bg-red-500" : "bg-blue-500")}
                        style={{ width: `${Math.min(100, ((editReviewForm.mediaSizes || []).reduce((a: number, b: number) => a + b, 0) / (20 * 1024 * 1024)) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <button 
                    type="submit"
                    className={cn("w-full py-4 text-white font-bold rounded-2xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2", currentButton)}
                  >
                    수정 완료
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Lightboxes */}
      <AnimatePresence>
        {globalLightboxData && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[99999] bg-black/95 flex items-center justify-center p-4 sm:p-8"
            onClick={(e) => {
              if (lightboxSwiped.current) {
                lightboxSwiped.current = false;
                return;
              }
              if (e.target === e.currentTarget && Date.now() - globalLightboxMountTime.current > 300) {
                setGlobalLightboxData(null);
              }
            }}
            onTouchStart={(e) => {
              const touch = e.touches[0];
              (e.currentTarget as any).touchStartX = touch.clientX;
            }}
            onTouchEnd={(e) => {
              if (isZoomed) return;
              const touchStartX = (e.currentTarget as any).touchStartX;
              if (touchStartX === undefined) return;
              const touchEndX = e.changedTouches[0].clientX;
              const diff = touchStartX - touchEndX;
              if (diff > 50) {
                lightboxSwiped.current = true;
                setGlobalLightboxData(prev => prev ? { ...prev, index: (prev.index + 1) % prev.urls.length } : null);
              } else if (diff < -50) {
                lightboxSwiped.current = true;
                setGlobalLightboxData(prev => prev ? { ...prev, index: (prev.index - 1 + prev.urls.length) % prev.urls.length } : null);
              }
              (e.currentTarget as any).touchStartX = undefined;
            }}
          >
            <button 
              className="absolute top-[max(env(safe-area-inset-top,2rem),2rem)] right-4 sm:right-8 text-white/60 hover:text-white transition-colors z-[99999]"
              onClick={() => setGlobalLightboxData(null)}
            >
              <X className="w-8 h-8" />
            </button>
            
            {globalLightboxData.urls.length > 1 && (
              <>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setGlobalLightboxData(prev => prev ? { ...prev, index: (prev.index - 1 + prev.urls.length) % prev.urls.length } : null);
                  }}
                  className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition-all z-[99999]"
                >
                  <ChevronLeft className="w-8 h-8 sm:w-10 sm:h-10" />
                </button>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setGlobalLightboxData(prev => prev ? { ...prev, index: (prev.index + 1) % prev.urls.length } : null);
                  }}
                  className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition-all z-[99999]"
                >
                  <ChevronRight className="w-8 h-8 sm:w-10 sm:h-10" />
                </button>
              </>
            )}

            <AnimatePresence mode="wait">
              {(() => {
                const url = globalLightboxData.urls[globalLightboxData.index];
                const youtubeMatch = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([a-zA-Z0-9_-]+)/);
                const twitterMatch = url.match(/(?:twitter\.com|x\.com)\/[a-zA-Z0-9_]+\/status\/(\d+)/);
                
                if (youtubeMatch) {
                  return (
                    <motion.div
                      key={globalLightboxData.index}
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="w-full max-w-4xl aspect-video z-50"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <iframe 
                        src={`https://www.youtube.com/embed/${youtubeMatch[1]}?autoplay=1`}
                        className="w-full h-full"
                        allow="autoplay; fullscreen"
                        allowFullScreen
                      />
                    </motion.div>
                  );
                }

                if (twitterMatch) {
                  return (
                    <motion.div
                      key={globalLightboxData.index}
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="w-full max-w-md bg-white rounded-xl overflow-hidden z-50 p-4 flex flex-col items-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <TwitterEmbed id={twitterMatch[1]} />
                      <p className="text-[10px] text-gray-400 mt-2 px-4 text-center break-keep">* 트위터 정책에 따라 영상이 재생되지 않을 수 있습니다. 원본 링크에서 확인해주세요.</p>
                    </motion.div>
                  );
                }
                
                if (url.match(/\.(mp4|webm|ogg|mov|m4v|avi|wmv)/i) || url.includes('video')) {
                  return (
                    <motion.video 
                      key={globalLightboxData.index}
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      src={url} 
                      controls
                      autoPlay
                      muted
                      playsInline
                      className="max-w-full max-h-full object-contain shadow-2xl z-50 cursor-zoom-in touch-manipulation"
                      draggable={false}
                      onClick={(e) => e.stopPropagation()}
                    />
                  );
                }
                
                return (
                  <motion.div
                    key={globalLightboxData.index}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="w-full h-full flex items-center justify-center z-50"
                    onClick={(e) => {
                      e.stopPropagation();
                      setGlobalLightboxData(null);
                    }}
                  >
                    <TransformWrapper
                      initialScale={1}
                      minScale={1}
                      maxScale={5}
                      centerOnInit
                      wheel={{ step: 0.1 }}
                      doubleClick={{ mode: "zoomIn" }}
                      onTransformed={(ref) => setIsZoomed(ref.state.scale > 1.01)}
                    >
                      <TransformComponent wrapperClass="!w-full !h-full flex items-center justify-center" contentClass="!w-full !h-full flex items-center justify-center">
                        <img
                          src={url} 
                          alt="Lightbox media"
                          className="max-w-full max-h-[90vh] object-contain shadow-2xl cursor-zoom-in active:cursor-grabbing touch-manipulation"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </TransformComponent>
                    </TransformWrapper>
                  </motion.div>
                );
              })()}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StarRatingInput({ value, onChange, required = false }: { value: number, onChange: (val: number) => void, required?: boolean }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const isHalf = value === star - 0.5;
        const isFull = value >= star;
        return (
          <div key={star} className="relative w-8 h-8 md:w-6 md:h-6 cursor-pointer touch-manipulation">
            <div 
              className="absolute inset-y-0 left-0 w-1/2 z-10" 
              onClick={() => onChange(star - 0.5)}
            />
            <div 
              className="absolute inset-y-0 right-0 w-1/2 z-10" 
              onClick={() => onChange(star)}
            />
            <div className="w-full h-full relative">
              <Star className="w-full h-full text-gray-200 absolute top-0 left-0" />
              <div className={cn("absolute top-0 left-0 h-full overflow-hidden", isHalf ? "w-1/2" : isFull ? "w-full" : "w-0")}>
                <Star className="w-8 h-8 md:w-6 md:h-6 fill-amber-400 text-amber-400" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CardItem({ card, setSelectedCard, average }: { card: Card, setSelectedCard: (card: Card) => void, average?: {overall: number, story: number, directing: number, count: number} }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      onClick={() => setSelectedCard(card)}
      className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-white border border-gray-200 cursor-pointer shadow-sm hover:shadow-xl transition-all"
      whileHover={{ y: -8 }}
    >
      {card.imageUrls?.[0] ? (
        <img 
          src={card.imageUrls[0]} 
          alt={card.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="w-full h-full bg-gray-100 flex items-center justify-center transition-transform duration-700 group-hover:scale-105">
          <ImageIcon className="w-8 h-8 text-gray-300" />
        </div>
      )}
      
      {/* Top Right Badges */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
        <div className="px-2.5 h-6 flex items-center justify-center rounded-lg bg-black/40 backdrop-blur-md border border-white/20 text-[10px] font-bold text-white uppercase tracking-wider shadow-lg">
          {card.category}
        </div>
        <div className="px-2.5 h-6 flex items-center justify-center rounded-lg bg-amber-500/90 backdrop-blur-md border border-amber-400/50 gap-1.5 shadow-lg">
          <Star className="w-3 h-3 fill-white text-white" />
          <span className="text-[10px] font-black text-white tracking-tighter">
            {average && average.overall > 0 ? average.overall.toFixed(1) : '0.0'}
          </span>
        </div>
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />
      
      <div className="absolute bottom-0 left-0 right-0 p-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[11px] font-bold text-white uppercase tracking-widest drop-shadow-md flex items-center gap-1">
            {card.character}
            <span className={cn(
              "text-[10px]",
              (card.rarity || 5) === 5 ? "text-amber-300" : "text-purple-300"
            )}>★{card.rarity || 5}</span>
          </span>
          <span className={cn(
            "px-2.5 min-w-[40px] h-5 inline-flex items-center justify-center rounded-lg text-[10px] font-bold border backdrop-blur-md uppercase tracking-wider transition-all",
            (card.color === '레드' || card.color === '빨강') && "bg-red-50/90 border-red-200 text-red-600 shadow-sm",
            (card.color === '블루' || card.color === '파랑') && "bg-blue-50/90 border-blue-200 text-blue-600 shadow-sm",
            (card.color === '골드' || card.color === '노랑') && "bg-amber-50/90 border-amber-200 text-amber-700 shadow-sm",
            (card.color === '그린' || card.color === '초록') && "bg-green-50/90 border-green-200 text-green-700 shadow-sm",
            (card.color === '퍼플' || card.color === '보라') && "bg-purple-50/90 border-purple-200 text-purple-700 shadow-sm",
            (card.color === '핑크' || card.color === '분홍') && "bg-pink-50/90 border-pink-200 text-pink-600 shadow-sm",
          )}>
            {card.color === '빨강' ? '레드' : card.color === '파랑' ? '블루' : card.color === '노랑' ? '골드' : card.color === '초록' ? '그린' : card.color === '보라' ? '퍼플' : card.color === '분홍' ? '핑크' : card.color}
          </span>
          <span className="px-2.5 min-w-[40px] h-5 inline-flex items-center justify-center rounded-lg bg-white/90 backdrop-blur-sm text-[10px] font-bold text-gray-900 border border-white/50 shadow-sm uppercase tracking-wider">
            {card.attribute === '공격' ? '공격' : card.attribute === '방어' ? '방어' : 'HP'}
          </span>
        </div>
        <h3 className="text-2xl font-bold text-white leading-tight drop-shadow-md mb-2">{card.name}</h3>
        
        <div className="flex items-center gap-3 lg:opacity-0 lg:group-hover:opacity-100 transition-all duration-300 h-[28px]">
          <div className="flex flex-col justify-between h-full">
            <span className="text-[8px] text-white/60 font-bold uppercase tracking-tighter leading-none">Story</span>
            <span className="text-[11px] text-white font-black leading-none">{average && average.story > 0 ? average.story.toFixed(1) : '-'}</span>
          </div>
          <div className="w-px h-3.5 bg-white/20" />
          <div className="flex flex-col justify-between h-full">
            <span className="text-[8px] text-white/60 font-bold uppercase tracking-tighter leading-none">Directing</span>
            <span className="text-[11px] text-white font-black leading-none">{average && average.directing > 0 ? average.directing.toFixed(1) : '-'}</span>
          </div>
          <div className="w-px h-3.5 bg-white/20" />
          <div className="flex flex-col justify-between h-full">
            <span className="text-[8px] text-white/60 font-bold uppercase tracking-tighter leading-none">Reviews</span>
            <span className="text-[11px] text-white font-black leading-none">{average ? average.count : 0}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function CommentItem({ comment, comments, allComments, onDelete, onZoom, renderContentWithEmbeds, onReply, isAdmin, bannedIps, onBanIp }: { comment: Comment, comments: Comment[], allComments: Comment[], onDelete: () => void, onZoom: (urls: string[], index: number) => void, renderContentWithEmbeds: (content: string) => React.ReactNode, onReply: (comment: Comment) => void, isAdmin: boolean, bannedIps: string[], onBanIp: (ip: string | undefined) => void }) {
  const [isRevealed, setIsRevealed] = useState(false);

  const getNickname = () => {
    if (comment.nickname && comment.nickname !== '익명') return comment.nickname;
    
    // Scope anonymous numbering to the specific review
    const anonymousComments = [...comments]
      .filter(c => !c.nickname || c.nickname === '익명')
      .sort((a, b) => (a.createdAt?.toMillis?.() || Date.now()) - (b.createdAt?.toMillis?.() || Date.now()));
    
    const currentIdentifier = comment.visitorId || comment.ip || comment.id;
    const identifiers = anonymousComments.map(c => c.visitorId || c.ip || c.id);
    if (!identifiers.includes(currentIdentifier)) {
      identifiers.push(currentIdentifier);
    }
    
    const uniqueIdentifiers = Array.from(new Set(identifiers));
    const userIndex = uniqueIdentifiers.indexOf(currentIdentifier);
    
    return `익명${userIndex + 1}`;
  };

  const nickname = getNickname();
  const getCommentDepth = (commentId: string | null, depth = 0): number => {
    if (!commentId) return depth;
    const parentComment = comments.find(c => c.id === commentId);
    return parentComment ? getCommentDepth(parentComment.parentId, depth + 1) : depth;
  };
  const depth = getCommentDepth(comment.parentId);
  const isReply = depth > 0;

  return (
    <div 
      className={cn("flex gap-2 sm:gap-4 group")}
      style={{ marginLeft: isReply ? `calc(${Math.min(depth, 3)} * clamp(0.5rem, 3vw, 2.5rem))` : '0' }}
    >
      {isReply && <CornerDownRight className="w-3 h-3 text-gray-300 mt-2 shrink-0" />}
      <div className={cn("w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-full bg-white border border-gray-100 flex items-center justify-center text-[10px] sm:text-xs font-bold text-gray-300", isReply && "w-7 h-7 sm:w-8 sm:h-8")}>
        {nickname[0]}
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        {isAdmin && comment.ip && (
          <div className="mb-0.5">
            <span className="text-[8px] sm:text-[9px] text-gray-400 font-mono bg-gray-100 px-1 py-0.5 rounded">
              {comment.ip}
            </span>
          </div>
        )}
        <div className="flex items-start justify-between gap-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span className="text-xs font-bold text-gray-900 truncate max-w-[100px] sm:max-w-none">{nickname}</span>
            <span className="text-[9px] text-gray-400 font-sans shrink-0">
              {comment.createdAt?.toDate().toLocaleString() || '...'}
            </span>
            {comment.isSpoiler && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-600 text-[8px] font-black uppercase tracking-tighter border border-amber-100 shrink-0">Spoiler</span>
            )}
          </div>
          <div className="flex items-center gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-all shrink-0">
            {isAdmin && comment.ip && !bannedIps.includes(comment.ip) && (
              <button 
                onClick={() => onBanIp(comment.ip)}
                className="p-1 text-gray-400 hover:text-red-600 transition-all"
                title="IP 차단"
              >
                <Shield className="w-3 h-3" />
              </button>
            )}
            <button 
              onClick={() => onReply(comment)}
              className="p-1 text-gray-400 hover:text-blue-500 transition-all"
            >
              <MessageSquare className="w-3 h-3" />
            </button>
            <button 
              onClick={onDelete}
              className="p-1 text-gray-400 hover:text-red-500 transition-all"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
        
        {comment.isSpoiler && !isRevealed ? (
          <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-amber-700">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold">스포일러 주의</span>
            </div>
            <button 
              onClick={() => setIsRevealed(true)}
              className="text-[10px] font-black text-amber-600 hover:text-amber-700 underline underline-offset-2"
            >
              보기
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {renderContentWithEmbeds(comment.content)}
            {comment.mediaUrls && comment.mediaUrls.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {comment.mediaUrls.map((url, idx) => {
                  const youtubeMatch = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([a-zA-Z0-9_-]+)/);
                  const twitterMatch = url.match(/(?:twitter\.com|x\.com)\/[a-zA-Z0-9_]+\/status\/(\d+)/);

                  return (
                    <div key={idx} className="mt-2 rounded-xl overflow-hidden border border-gray-100 bg-gray-50 max-w-sm">
                      {youtubeMatch ? (
                        <iframe 
                          src={`https://www.youtube.com/embed/${youtubeMatch[1]}`}
                          className="w-full aspect-video"
                          allowFullScreen
                        />
                      ) : twitterMatch ? (
                        <div className="p-2 bg-white flex flex-col items-center">
                          <TwitterEmbed id={twitterMatch[1]} />
                          <p className="text-[10px] text-gray-400 mt-1 px-4 text-center break-keep">* 트위터 정책에 따라 영상이 재생되지 않을 수 있습니다. 원본 링크에서 확인해주세요.</p>
                        </div>
                      ) : url.includes('video') || url.match(/\.(mp4|webm|ogg|mov|m4v|avi|wmv)/i) ? (
                        <video playsInline src={url} className="w-full object-contain" />
                      ) : (
                        <img 
                          src={url} 
                          alt={`Comment media ${idx}`} 
                          className="w-full object-contain cursor-zoom-in touch-manipulation"
                          referrerPolicy="no-referrer"
                          onClick={() => onZoom(comment.mediaUrls || [], idx)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {comment.isSpoiler && (
              <button 
                onClick={() => setIsRevealed(false)}
                className="text-[8px] font-bold text-gray-400 hover:text-gray-600 flex items-center gap-1 transition-colors"
              >
                <EyeOff className="w-2.5 h-2.5" />
                가리기
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ReviewCard({ review, allReviews, allCardComments, accentColor, buttonColor, onDelete, onEdit, onLike, isAdmin, userIp, visitorId, user, onZoom, bannedIps, onBanIp }: { review: Review, allReviews: Review[], allCardComments: Comment[], accentColor: string, buttonColor: string, onDelete: () => void, onEdit: () => void, onLike: (review: Review) => void, isAdmin: boolean, userIp: string, visitorId: string, user: User | null, onZoom: (urls: string[], index: number) => void, bannedIps: string[], onBanIp: (ip: string | undefined) => void }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [nickname, setNickname] = useState('');
  const [commentPassword, setCommentPassword] = useState('');
  const [commentMediaUrls, setCommentMediaUrls] = useState<string[]>([]);
  const [uploadingCommentImage, setUploadingCommentImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isCommentSpoiler, setIsCommentSpoiler] = useState(false);
  const [mediaIndex, setMediaIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentsPage, setCommentsPage] = useState(1);
  const [commentSortBy, setCommentSortBy] = useState<'newest' | 'oldest'>('newest');
  const COMMENTS_PER_PAGE = 10;

  const getNickname = () => {
    if (review.nickname && review.nickname !== '익명') return review.nickname;
    const anonymousReviews = [...allReviews]
      .filter(r => !r.nickname || r.nickname === '익명')
      .sort((a, b) => (a.createdAt?.toMillis?.() || Date.now()) - (b.createdAt?.toMillis?.() || Date.now()));
    const uniqueIdentifiers = Array.from(new Set(anonymousReviews.map(r => r.visitorId || r.ip || r.id)));
    const userIndex = uniqueIdentifiers.indexOf(review.visitorId || review.ip || review.id);
    return `익명${userIndex + 1}`;
  };

  const displayNickname = getNickname();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const renderContentWithEmbeds = (content: string) => {
    let processedContent = content.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/\*(.*?)\*/g, '<i>$1</i>');
    const urlRegex = /(https?:\/\/[^\s<]+)/g;
    const parts = processedContent.split(urlRegex);

    return (
      <div className="text-sm text-gray-600 whitespace-pre-wrap space-y-2">
        {parts.map((part, i) => {
          if (part.match(urlRegex)) {
            const youtubeRegex = /(?:youtu\.be\/|youtube\.com\/watch\?v=)([a-zA-Z0-9_-]+)/;
            const twitterRegex = /(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/;
            
            const ytMatch = part.match(youtubeRegex);
            if (ytMatch) {
              return (
                <div key={i} className="rounded-xl overflow-hidden border border-gray-100 shadow-sm max-w-sm my-2">
                  <iframe 
                    src={`https://www.youtube.com/embed/${ytMatch[1]}`}
                    className="w-full aspect-video"
                    allowFullScreen
                  />
                </div>
              );
            }
            
            const twMatch = part.match(twitterRegex);
            if (twMatch) {
              return (
                <div key={i} className="max-w-sm overflow-hidden rounded-xl border border-gray-100 shadow-sm bg-white p-2 flex flex-col items-center my-2">
                  <TwitterEmbed id={twMatch[1]} />
                  <p className="text-[10px] text-gray-400 mt-1 px-4 text-center break-keep">* 트위터 정책에 따라 영상이 재생되지 않을 수 있습니다. 원본 링크에서 확인해주세요.</p>
                </div>
              );
            }
            
            return <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline break-all">{part}</a>;
          }

          return (
            <div key={i} className="inline" dangerouslySetInnerHTML={{ __html: part }} />
          );
        })}
      </div>
    );
  };

  useEffect(() => {
    const q = query(
      collection(db, 'comments'),
      where('reviewId', '==', review.id)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const commentList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment));
      commentList.sort((a, b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0));
      setComments(commentList);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'comments'));
    return () => unsubscribe();
  }, [review.id]);

  const [replyTo, setReplyTo] = useState<Comment | null>(null);

  const handleReply = (comment: Comment) => {
    setReplyTo(comment);
    
    const anonymousComments = [...comments]
      .filter(c => !c.nickname || c.nickname === '익명')
      .sort((a, b) => (a.createdAt?.toMillis?.() || Date.now()) - (b.createdAt?.toMillis?.() || Date.now()));
    const uniqueIdentifiers = Array.from(new Set(anonymousComments.map(c => c.visitorId || c.ip || c.id)));
    const userIndex = uniqueIdentifiers.indexOf(comment.visitorId || comment.ip || comment.id);
    const nickname = comment.nickname && comment.nickname !== '익명' ? comment.nickname : `익명${userIndex + 1}`;
    
    setCommentText(`@${nickname} `);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bannedIps.includes(userIp)) {
      await customAlert("접근이 차단된 IP입니다. 부적절한 글 작성 및 도배 행위로 인해 차단되었을 수 있습니다.");
      return;
    }
    const cleanContent = commentText.replace(/<[^>]*>?/gm, '').trim();
    if (!cleanContent && commentMediaUrls.length === 0) return;
    if (commentPassword.length < 4) {
      await customAlert("비밀번호는 4자리 이상이어야 합니다. (작성하신 글을 삭제할 때 필요합니다.)");
      return;
    }
    try {
      await addDoc(collection(db, 'comments'), {
        reviewId: review.id,
        cardId: review.cardId,
        parentId: replyTo?.id || null,
        content: commentText,
        nickname: nickname || '익명',
        password: commentPassword || '',
        mediaUrls: commentMediaUrls,
        isSpoiler: isCommentSpoiler,
        ip: userIp,
        visitorId: (window as any).visitorId || localStorage.getItem('visitor_id') || '',
        createdAt: serverTimestamp()
      });
      
      // Update comment count on review
      const reviewRef = doc(db, 'reviews', review.id);
      await updateDoc(reviewRef, {
        commentCount: increment(1)
      });

      setCommentText('');
      setCommentPassword('');
      setCommentMediaUrls([]);
      setIsCommentSpoiler(false);
      setReplyTo(null);
    } catch (error) {
      await customAlert("댓글 등록에 실패했습니다. 다시 시도해주세요.");
      handleFirestoreError(error, OperationType.CREATE, 'comments');
    }
  };

  const handleCommentImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    setUploadingCommentImage(true);
    setUploadProgress(0);
    
    try {
      const uploadPromises = files.map(async (file) => {
        const isVideo = file.type.startsWith('video/');
        const limit = isVideo ? 100 : 10;
        if (file.size > limit * 1024 * 1024) {
          throw new Error(`${file.name}은(는) 너무 큽니다 (최대 ${limit}MB)`);
        }
        return uploadMedia(file, 'comment', setUploadProgress);
      });
      
      const urls = await Promise.all(uploadPromises);
      setCommentMediaUrls(prev => [...prev, ...urls]);
    } catch (error: any) {
      await customAlert(`이미지 업로드에 실패했습니다: ${error.message}\n\n[해결 방법]\nFirebase Storage 요금제 문제일 수 있습니다. .env 파일에 VITE_CLOUDINARY_CLOUD_NAME과 VITE_CLOUDINARY_UPLOAD_PRESET을 설정하여 무료로 미디어를 업로드하세요.`);
    } finally {
      setUploadingCommentImage(false);
      setUploadProgress(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleDeleteComment = async (comment: Comment) => {
    if (isAdmin) {
      if (!(await customConfirm("관리자 권한으로 삭제하시겠습니까?"))) return;
    } else {
      const pwd = await customPrompt("삭제하려면 비밀번호를 입력하세요:");
      if (pwd === null) return;
      if (pwd !== comment.password) {
        await customAlert("비밀번호가 일치하지 않습니다.");
        return;
      }
    }
    try {
      await deleteDoc(doc(db, 'comments', comment.id));
      
      // Update comment count on review
      const reviewRef = doc(db, 'reviews', review.id);
      await updateDoc(reviewRef, {
        commentCount: increment(-1)
      });

      await customAlert("삭제되었습니다.");
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `comments/${comment.id}`);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/80 backdrop-blur-sm border border-gray-100 rounded-3xl overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
    >
      <div className="p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-400 font-bold text-lg shrink-0">
              {displayNickname[0]}
            </div>
            <div className="min-w-0">
              {isAdmin && review.ip && (
                <div className="mb-1">
                  <span className="text-[9px] text-gray-400 font-mono bg-gray-100 px-1.5 py-0.5 rounded">
                    {review.ip}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold text-gray-900 truncate max-w-[120px] sm:max-w-none">{displayNickname}</p>
                {review.ratings && (
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-100 shrink-0">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span className="text-[10px] font-bold text-amber-700">{Number(review.ratings.overall || 0).toFixed(1)}</span>
                  </div>
                )}
              </div>
              <p className="text-[10px] text-gray-400 font-sans">
                {review.createdAt?.toDate().toLocaleString() || '작성 중...'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {isAdmin && review.ip && !bannedIps.includes(review.ip) && (
              <button 
                onClick={() => onBanIp(review.ip)}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                title="IP 차단"
              >
                <Shield className="w-4 h-4" />
              </button>
            )}
            <button 
              onClick={onEdit}
              className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-full transition-colors"
              title="수정"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button 
              onClick={onDelete}
              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
              title="삭제"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {review.isSpoiler && !isRevealed ? (
            <div className="relative rounded-3xl overflow-hidden border border-amber-100 bg-amber-50/30 p-10 flex flex-col items-center justify-center text-center gap-4 min-h-[200px]">
              <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 shadow-inner">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div>
                <p className="font-bold text-amber-900 text-lg">스포일러 주의</p>
                <p className="text-sm text-amber-700 mt-1">이 글은 스포일러를 포함하고 있을 수 있습니다.</p>
              </div>
              <button 
                onClick={() => setIsRevealed(true)}
                className="px-8 py-3 bg-amber-600 text-white text-sm font-bold rounded-2xl shadow-lg hover:bg-amber-700 hover:scale-105 transition-all flex items-center gap-2"
              >
                <Eye className="w-4 h-4" />
                내용 보기
              </button>
            </div>
          ) : (
            <>
              {renderContentWithEmbeds(review.content)}
              
              {review.mediaUrls && review.mediaUrls.length > 0 && (
                <div 
                  className="relative w-full overflow-hidden rounded-2xl bg-gray-50 border border-gray-100"
                  onTouchStart={(e) => {
                    const touch = e.touches[0];
                    (e.currentTarget as any).touchStartX = touch.clientX;
                  }}
                  onTouchEnd={(e) => {
                    if (window.visualViewport && window.visualViewport.scale > 1.01) return;
                    const touchStartX = (e.currentTarget as any).touchStartX;
                    if (touchStartX === undefined) return;
                    const touchEndX = e.changedTouches[0].clientX;
                    const diff = touchStartX - touchEndX;
                    if (diff > 50) {
                      setMediaIndex(prev => Math.min(review.mediaUrls!.length - 1, prev + 1));
                    } else if (diff < -50) {
                      setMediaIndex(prev => Math.max(0, prev - 1));
                    }
                    (e.currentTarget as any).touchStartX = undefined;
                  }}
                >
                  <div className="flex transition-transform duration-300 ease-in-out" style={{ transform: `translateX(-${mediaIndex * 100}%)` }}>
                    {review.mediaUrls.map((url, idx) => {
                      const youtubeMatch = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([a-zA-Z0-9_-]+)/);
                      const twitterMatch = url.match(/(?:twitter\.com|x\.com)\/[a-zA-Z0-9_]+\/status\/(\d+)/);
                      
                      return (
                        <div key={idx} className="w-full shrink-0 flex justify-center items-center">
                          {youtubeMatch ? (
                            <iframe 
                              src={`https://www.youtube.com/embed/${youtubeMatch[1]}`}
                              className="w-full aspect-video"
                              allowFullScreen
                            />
                          ) : twitterMatch ? (
                            <div className="w-full flex flex-col items-center p-4 bg-white rounded-2xl">
                              <TwitterEmbed id={twitterMatch[1]} />
                              <p className="text-[10px] text-gray-400 mt-2 px-4 text-center break-keep">* 트위터 정책에 따라 영상이 재생되지 않을 수 있습니다. 원본 링크에서 확인해주세요.</p>
                            </div>
                          ) : url.includes('video') || url.match(/\.(mp4|webm|ogg|mov|m4v|avi|wmv)/i) ? (
                            <video playsInline src={url} controls className="w-full max-h-[500px] object-contain" />
                          ) : (
                            <img 
                              src={url} 
                              alt={`Review media ${idx}`} 
                              className="w-full max-h-[500px] object-contain cursor-zoom-in touch-manipulation"
                              referrerPolicy="no-referrer"
                              onClick={() => onZoom(review.mediaUrls || [], idx)}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {review.mediaUrls.length > 1 && (
                    <>
                      <button 
                        onClick={() => setMediaIndex(prev => Math.max(0, prev - 1))}
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/20 text-white hover:bg-black/40"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => setMediaIndex(prev => Math.min(review.mediaUrls!.length - 1, prev + 1))}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/20 text-white hover:bg-black/40"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 bg-black/30 px-3 py-1.5 rounded-full backdrop-blur-sm z-10">
                        {review.mediaUrls.map((_, idx) => (
                          <button 
                            key={idx}
                            onClick={() => setMediaIndex(idx)}
                            className={cn("w-2 h-2 rounded-full transition-all", mediaIndex === idx ? "bg-white" : "bg-white/50")}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
              {review.isSpoiler && (
                <button 
                  onClick={() => setIsRevealed(false)}
                  className="text-[10px] font-bold text-gray-400 hover:text-gray-600 flex items-center gap-1 mt-4 transition-colors"
                >
                  <EyeOff className="w-3 h-3" />
                  스포일러 다시 가리기
                </button>
              )}
            </>
          )}
        </div>

        <div className="mt-8 pt-6 border-t border-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setShowComments(!showComments)}
              className={cn("flex items-center gap-2 text-xs font-bold transition-colors", showComments ? accentColor : "text-gray-400 hover:text-gray-600")}
            >
              <MessageSquare className="w-4 h-4" />
              댓글 {comments.length}개
            </button>
            <button 
              onClick={() => onLike(review)}
              className={cn(
                "flex items-center gap-2 text-xs font-bold transition-all active:scale-125",
                (user && review.likedBy?.includes(user.uid)) || (!user && review.likedBy?.includes(visitorId)) ? "text-red-500" : "text-gray-400 hover:text-red-400"
              )}
            >
              <Heart className={cn("w-4 h-4", ((user && review.likedBy?.includes(user.uid)) || (!user && review.likedBy?.includes(visitorId))) && "fill-current")} />
              좋아요 {review.likes || 0}
            </button>
          </div>
          {review.ratings && (review.ratings.story > 0 || review.ratings.directing > 0) && (
            <div className="hidden sm:flex items-center gap-4 text-[10px] font-bold text-gray-400">
              {review.ratings.story > 0 && (
                <div className="flex items-center gap-1">
                  <span className="text-gray-300">STORY</span>
                  <span className="text-gray-600">{Number(review.ratings.story || 0).toFixed(1)}</span>
                </div>
              )}
              {review.ratings.directing > 0 && (
                <div className="flex items-center gap-1">
                  <span className="text-gray-300">DIRECTING</span>
                  <span className="text-gray-600">{Number(review.ratings.directing || 0).toFixed(1)}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showComments && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-gray-50/50 border-t border-gray-100"
          >
            <div className="p-6 sm:p-8 border-b border-gray-100 bg-gray-50/30">
              <form onSubmit={handleAddComment} className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input 
                    type="text"
                    placeholder="닉네임"
                    className="flex-1 min-w-[100px] bg-white border border-gray-100 rounded-xl px-3 h-[38px] text-[10px] focus:outline-none focus:ring-2 focus:ring-gray-200"
                    value={nickname}
                    onChange={e => setNickname(e.target.value)}
                  />
                  <input 
                    type="password"
                    autoComplete="new-password"
                    placeholder="비밀번호 (4자 이상)"
                    className="flex-1 min-w-[120px] bg-white border border-gray-100 rounded-xl px-3 h-[38px] text-[10px] focus:outline-none focus:ring-2 focus:ring-gray-200"
                    value={commentPassword}
                    onChange={e => setCommentPassword(e.target.value)}
                  />
                  <div className="flex items-center justify-center gap-1.5 px-3 bg-white border border-gray-100 rounded-xl py-2 h-[38px] flex-1 min-w-[100px]">
                    <input 
                      type="checkbox"
                      id={`spoiler-comment-${review.id}`}
                      checked={isCommentSpoiler}
                      onChange={e => setIsCommentSpoiler(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-gray-300 text-amber-500 focus:ring-amber-500"
                    />
                    <label htmlFor={`spoiler-comment-${review.id}`} className="text-[10px] font-bold text-gray-400 cursor-pointer whitespace-nowrap">스포일러</label>
                  </div>
                </div>
                
                <div className="relative">
                  <RichTextEditor
                    id={`comment-input-${review.id}`}
                    placeholder="댓글을 입력하세요..."
                    value={commentText}
                    onChange={val => setCommentText(val)}
                    className="bg-white border-gray-100 min-h-[80px] text-xs pr-12"
                  />
                  <button 
                    type="submit"
                    className={cn("absolute bottom-3 right-3 p-2 text-white rounded-xl shadow-md transition-all hover:scale-105 active:scale-95 z-10", buttonColor)}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

                {commentMediaUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {commentMediaUrls.map((url, index) => {
                      const twitterMatch = url.match(/(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/);
                      const youtubeMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]+)/);
                      return (
                        <div key={index} className="relative w-12 h-12 rounded-lg overflow-hidden border border-gray-100 group bg-gray-50 flex items-center justify-center">
                          {twitterMatch ? (
                            <div className="flex flex-col items-center gap-0.5 text-blue-500">
                              <Twitter className="w-3 h-3" />
                              <span className="text-[6px] font-bold">트위터</span>
                            </div>
                          ) : youtubeMatch ? (
                            <div className="flex flex-col items-center gap-0.5 text-red-600">
                              <Youtube className="w-3 h-3" />
                              <span className="text-[6px] font-bold">유튜브</span>
                            </div>
                          ) : url.match(/\.(mp4|webm|ogg|mov|m4v|avi|wmv)/i) || url.includes('video') ? (
                            <video playsInline src={url} className="w-full h-full object-cover" />
                          ) : (
                            <img src={url} alt={`Preview ${index}`} className="w-full h-full object-cover" />
                          )}
                          <button 
                            type="button"
                            onClick={() => setCommentMediaUrls(prev => prev.filter((_, i) => i !== index))}
                            className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </form>
            </div>

            {comments.length > 0 ? (
              <div className="p-6 sm:p-8 space-y-8 max-h-[800px] overflow-y-auto custom-scrollbar">
                <div className="flex justify-end gap-2 text-xs font-medium text-gray-500 mb-4">
                  <button 
                    onClick={() => setCommentSortBy('newest')}
                    className={cn("transition-colors", commentSortBy === 'newest' ? "text-gray-900 font-bold" : "hover:text-gray-700")}
                  >
                    최신순
                  </button>
                  <span className="text-gray-300">|</span>
                  <button 
                    onClick={() => setCommentSortBy('oldest')}
                    className={cn("transition-colors", commentSortBy === 'oldest' ? "text-gray-900 font-bold" : "hover:text-gray-700")}
                  >
                    오래된순
                  </button>
                </div>
                {(() => {
                  const topLevelComments = comments
                    .filter(c => !c.parentId)
                    .sort((a, b) => {
                      const timeA = a.createdAt?.toMillis() || Date.now();
                      const timeB = b.createdAt?.toMillis() || Date.now();
                      return commentSortBy === 'newest' ? timeB - timeA : timeA - timeB;
                    });
                  
                  const totalPages = Math.ceil(topLevelComments.length / COMMENTS_PER_PAGE);
                  const paginatedTopLevel = topLevelComments.slice((commentsPage - 1) * COMMENTS_PER_PAGE, commentsPage * COMMENTS_PER_PAGE);

                  const getDescendants = (parentId: string): Comment[] => {
                    return comments
                      .filter(c => c.parentId === parentId)
                      .sort((a, b) => (a.createdAt?.toMillis() || Date.now()) - (b.createdAt?.toMillis() || Date.now())) // Replies are always oldest first
                      .flatMap(c => [c, ...getDescendants(c.id)]);
                  };

                  const displayComments = paginatedTopLevel.flatMap(c => [c, ...getDescendants(c.id)]);

                  return (
                    <>
                      <div className="space-y-8">
                        {displayComments.map((comment) => (
                          <CommentItem 
                            key={comment.id} 
                            comment={comment} 
                            comments={comments}
                            allComments={allCardComments}
                            onDelete={() => handleDeleteComment(comment)}
                            onZoom={(urls, index) => onZoom(urls, index)}
                            renderContentWithEmbeds={renderContentWithEmbeds}
                            onReply={handleReply}
                            isAdmin={isAdmin}
                            bannedIps={bannedIps}
                            onBanIp={onBanIp}
                          />
                        ))}
                      </div>
                      
                      {totalPages > 1 && (
                        <div className="mt-10 flex items-center justify-center gap-4 pt-6 border-t border-gray-100">
                          <button 
                            disabled={commentsPage === 1}
                            onClick={() => setCommentsPage(prev => Math.max(1, prev - 1))}
                            className="p-2 rounded-xl bg-white border border-gray-200 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed hover:text-gray-600 transition-all"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <span className="text-xs font-bold text-gray-400">
                            Page <span className="text-gray-900">{commentsPage}</span> of {totalPages}
                          </span>
                          <button 
                            disabled={commentsPage === totalPages}
                            onClick={() => setCommentsPage(prev => Math.min(totalPages, prev + 1))}
                            className="p-2 rounded-xl bg-white border border-gray-200 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed hover:text-gray-600 transition-all"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="p-6 sm:p-8 text-center text-gray-400 text-xs">
                첫 번째 댓글을 남겨보세요!
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
