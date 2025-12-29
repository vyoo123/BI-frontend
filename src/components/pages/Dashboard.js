import React, { useState, useEffect, useCallback, useRef} from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend  } from 'recharts';
import { TrendingUp, Users, Camera, Edit3, Award, Filter, Calendar, AlertTriangle, ChevronDown } from 'lucide-react';
import {  
  LoadingContainer, 
  ErrorContainer, 
  LoadingSpinner,
  Container,
  MainContent, 
  ChartCard,
  ChartCardVendedor,
  ChartTitle,
  ChartsGrid,
  MetricCard,
  MetricHeader,
  MetricIcon,
  MetricLabel,
  MetricValue,
  MetricsGrid,
  PageTitle,
  RankingGrid,
  HeaderContainer,
  HeaderLogo,
  HeaderContent, 
  StatusIndicator,
  CenterOnSmall,
} from '../styles/StylesDashboard';


// Função de debounce para evitar muitas chamadas
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

const Dashboard = ({ userOperations = [], onLogout }) => {

  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const authenticatedFetch = async (url, options = {}) => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      console.error('❌ Token não encontrado!');
      onLogout(); // Redirecionar para login
      throw new Error('Token não encontrado');
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers
    };

    return fetch(url, { ...options, headers });
  };
  // Estados do componente
 
  const [selectedOperations, setSelectedOperations] = useState(['all']);
  const [dateRange, setDateRange] = useState({
    start: getTodayDate(),
    end: getTodayDate()
  });
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const [showOperationsMenu, setShowOperationsMenu] = useState(false);
  const [showPeriodMenu, setShowPeriodMenu] = useState(false);
 
  
  // Estados dos dados - CONSOLIDADOS
  const [dashboardData, setDashboardData] = useState(null);
  const [operations, setOperations] = useState([]);
  const [operationsRanking, setOperationsRanking] = useState([]);
  const [hourlyData, setHourlyData] = useState([]);
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [showSellerModal, setShowSellerModal] = useState(false);
  const [comparisonPeriod, setComparisonPeriod] = useState('previous_day');
  const [comparisonData, setComparisonData] = useState(null);
  const [showMetricModal, setShowMetricModal] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState(null);
  const [metricHistory, setMetricHistory] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sellerHourlyData, setSellerHourlyData] = useState(null);
  const [loadingSellerHourly, setLoadingSellerHourly] = useState(false);
  const [bestDay, setBestDay] = useState(null);
  const [sellerPhotosDetail, setSellerPhotosDetail] = useState(null);
  const [loadingPhotosDetail, setLoadingPhotosDetail] = useState(false);
  const [photosSummary, setPhotosSummary] = useState(null);
  const [photographersRanking, setPhotographersRanking] = useState([]);
  const [editorsRanking, setEditorsRanking] = useState([]);
  const [photoEditorTab, setPhotoEditorTab] = useState('photographers');
  const [operationsComparison, setOperationsComparison] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [currentOperationIndex, setCurrentOperationIndex] = useState(0);
  const [isManualSelection, setIsManualSelection] = useState(false);
  const [loadingStates, setLoadingStates] = useState({ dashboard: true, hourly: true, comparison: true, photos: true, photographers: true });
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [paxStats, setPaxStats] = useState(null);
  const [revenueStats, setRevenueStats] = useState(null);
  const [lastCompletedOperationId, setLastCompletedOperationId] = useState(null);
 
 

  

  const API_BASE_URL = 'http://localhost:3001/api';

  // Debounce nos filtros para evitar muitas chamadas
  const debouncedOperations = useDebounce(selectedOperations, 500);
  const debouncedDateRange = useDebounce(dateRange, 800);

  // Ref para cancelar requisições se necessário
  const abortControllerRef = useRef();

  // Função para fechar dropdown ao clicar fora
  

  // Função simples para lidar com clique no vendedor (por enquanto só alert)
 const handleSellerClick = (seller) => {

  
  setSelectedSeller(seller);
  setShowSellerModal(true);
  
 
  try {
    loadSellerHourlyData(seller.photographer_id);
    console.log('✅ loadSellerHourlyData chamado');
  } catch (err) {
    console.error('❌ Erro ao chamar loadSellerHourlyData:', err);
  }
  
  try {
    loadSellerPhotosDetail(seller.photographer_id);
    console.log('✅ loadSellerPhotosDetail chamado');
  } catch (err) {
    console.error('❌ Erro ao chamar loadSellerPhotosDetail:', err);
  }
};


// Carregar operações do usuário logado
useEffect(() => {
  console.log('📍 Operações recebidas via props:', userOperations);
  if (userOperations && userOperations.length > 0) {
    setOperations(userOperations);
    console.log('✅ Operações setadas no estado:', userOperations.length);
  }
}, [userOperations]);

  // Função OTIMIZADA com cache no localStorage
const loadDashboardData = useCallback(async () => {
  // Cancelar requisição anterior se existir
  if (abortControllerRef.current) {
    abortControllerRef.current.abort();
  }

  // Não fazer chamada se ainda não carregou operações
  if (operations.length === 0 && !isInitialLoad) {
    return;
  }

  try {
    setLoading(true);
    setLoadingStates(prev => ({ ...prev, dashboard: true }));
    setError(null);

    // Para métricas agregadas, usar primeira operação ou 'all'
    const operationForMetrics = selectedOperations.includes('all') ? 'all' : selectedOperations[0];
    
    // Criar uma chave única para o cache baseada nos filtros
    const cacheKey = `dashboard_${operationForMetrics}_${dateRange.start}_${dateRange.end}`;
    
    // Verificar se existe cache válido
    const cachedData = localStorage.getItem(cacheKey);
    const cacheTimestamp = localStorage.getItem(`${cacheKey}_timestamp`);
    const now = new Date().getTime();
    const cacheAge = now - (cacheTimestamp || 0);
    const cacheValid = cachedData && cacheAge < 3600000; // Cache válido por 1 hora
    


    abortControllerRef.current = new AbortController();

    // UMA ÚNICA CHAMADA API ao invés de múltiplas
    const response = await authenticatedFetch (`${API_BASE_URL}/dashboard?operation=${operationForMetrics}&startDate=${dateRange.start}&endDate=${dateRange.end}`, {
      signal: abortControllerRef.current.signal
    });

    if (!response.ok) {
      throw new Error(`Erro ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    

    
    setDashboardData(data);

    // Carregar ranking de operações apenas uma vez ou quando necessário
    if (!operationsRanking.length || !isInitialLoad) {
      // Use a função diretamente sem referência à variável
      const loadRanking = async () => {
        try {
          // Criar chave de cache para o ranking
          const rankingCacheKey = `operations_ranking_${dateRange.start}_${dateRange.end}`;
          const cachedRanking = localStorage.getItem(rankingCacheKey);
          const rankingCacheTimestamp = localStorage.getItem(`${rankingCacheKey}_timestamp`);
          const rankingNow = new Date().getTime();
          const rankingCacheAge = rankingNow - (rankingCacheTimestamp || 0);
          const rankingCacheValid = cachedRanking && rankingCacheAge < 3600000; // Cache válido por 1 hora
          
          if (rankingCacheValid) {
            console.log('Usando ranking em cache');
            setOperationsRanking(JSON.parse(cachedRanking));
            return;
          }
          
          const rankingResponse = await authenticatedFetch(`${API_BASE_URL}/operations-ranking?startDate=${dateRange.start}&endDate=${dateRange.end}`);
          if (rankingResponse.ok) {
            const ranking = await rankingResponse.json();
            setOperationsRanking(ranking);
            
            // Salvar no cache
            try {
              localStorage.setItem(rankingCacheKey, JSON.stringify(ranking));
              localStorage.setItem(`${rankingCacheKey}_timestamp`, rankingNow.toString());
            } catch (rankingCacheError) {
              console.warn('Erro ao salvar cache de ranking:', rankingCacheError);
            }
          }
        } catch (rankingErr) {
          console.error('Erro ao carregar ranking de operações:', rankingErr);
        }
      };
      
      loadRanking();
    }

  } catch (err) {
    if (err.name !== 'AbortError') {
      console.error('Erro ao carregar dashboard:', err);
      setError(err.message);
    }
  } finally {
    setLoading(false);
    setLoadingStates(prev => ({ ...prev, dashboard: false }));
    setIsInitialLoad(false);
    const opId = selectedOperations.includes('all') ? 'all' : selectedOperations[0];
    setLastCompletedOperationId(opId);
  }
}, [selectedOperations, dateRange, operations.length, isInitialLoad, operationsRanking.length]);

const loadBestDay = useCallback(async () => {
  try {
    const operationForMetrics = selectedOperations.includes('all') ? 'all' : selectedOperations[0];
    
    console.log('Carregando melhor dia do mês...');
    
    const response = await authenticatedFetch(
      `${API_BASE_URL}/best-day?operation=${operationForMetrics}&startDate=${dateRange.start}`
    );

    if (!response.ok) {
      throw new Error(`Erro ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    setBestDay(data);
    console.log('Melhor dia carregado:', data);

  } catch (err) {
    console.error('Erro ao carregar melhor dia:', err);
    setBestDay(null);
  }
}, [selectedOperations, dateRange]);

// Função para buscar stats de faturamento
const fetchRevenueStats = async () => {
  try {
    const operation = selectedOperations.length === 1 ? selectedOperations[0] : 'all';
    
    const params = new URLSearchParams({
      operation: operation,
      startDate: dateRange.start,
      endDate: dateRange.end
    });

    console.log('💰 Buscando estatísticas de faturamento...');
    const response = await authenticatedFetch(`http://localhost:3001/api/revenue-stats?${params}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    setRevenueStats(data);
    console.log('✅ Revenue Stats carregado:', data);
  } catch (error) {
    console.error('❌ Erro ao buscar revenue stats:', error);
    setRevenueStats(null);
  }
};

const loadMetricHistory = useCallback(async (metricType) => {
  try {
    setLoadingHistory(true);
    const operationForMetrics = selectedOperations.includes('all') ? 'all' : selectedOperations[0];
    
    console.log('Carregando histórico da métrica:', metricType);
    
    const response = await authenticatedFetch(
      `${API_BASE_URL}/metric-history?operation=${operationForMetrics}&metric=${metricType}&currentDate=${dateRange.start}`
    );

    if (!response.ok) {
      throw new Error(`Erro ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    setMetricHistory(data);
    console.log('Histórico carregado:', data);

  } catch (err) {
    console.error('Erro ao carregar histórico:', err);
    setMetricHistory(null);
  } finally {
    setLoadingHistory(false);
  }
}, [selectedOperations, dateRange]);

const loadComparisonData = useCallback(async () => {
  try {
    setLoadingStates(prev => ({ ...prev, comparison: true }));
    const operationForMetrics = selectedOperations.includes('all') ? 'all' : selectedOperations[0];
    
    const cacheKey = `comparison_${operationForMetrics}_${dateRange.start}_${dateRange.end}`;
    const cachedData = localStorage.getItem(cacheKey);
    const cacheTimestamp = localStorage.getItem(`${cacheKey}_timestamp`);
    const now = new Date().getTime();
    const cacheAge = now - (cacheTimestamp || 0);
    const cacheValid = cachedData && cacheAge < 3600000;
    
    if (cacheValid) {
      console.log('Usando comparações em cache');
      setComparisonData(JSON.parse(cachedData));
      return;
    }

    console.log('Carregando dados de comparação...');
    
    const response = await authenticatedFetch(
      `${API_BASE_URL}/dashboard-comparison?operation=${operationForMetrics}&startDate=${dateRange.start}&endDate=${dateRange.end}`
    );

    if (!response.ok) {
      throw new Error(`Erro ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    try {
      localStorage.setItem(cacheKey, JSON.stringify(data));
      localStorage.setItem(`${cacheKey}_timestamp`, now.toString());
    } catch (cacheError) {
      console.warn('Erro ao salvar cache de comparação:', cacheError);
    }
    
    setComparisonData(data);
    console.log('Dados de comparação carregados');

  } catch (err) {
    console.error('Erro ao carregar comparações:', err);
    setComparisonData(null);
  } finally {
    setLoadingStates(prev => ({ ...prev, comparison: false }));
  }
}, [selectedOperations, dateRange]);

const handleMetricClick = (metricType, metricName, metricValue, metricIcon) => {
  setSelectedMetric({
    type: metricType,
    name: metricName,
    currentValue: metricValue,
    icon: metricIcon
  });
  setShowMetricModal(true);
  loadMetricHistory(metricType);
};
const loadPhotosSummary = useCallback(async () => {
  try {
    setLoadingStates(prev => ({ ...prev, photos: true }));
    const operationForMetrics = selectedOperations.includes('all') ? 'all' : selectedOperations[0];
    
    console.log('Carregando resumo de fotos...');
    
    const response = await authenticatedFetch(
      `${API_BASE_URL}/photos-summary?operation=${operationForMetrics}&startDate=${dateRange.start}&endDate=${dateRange.end}`
    );

    if (!response.ok) {
      throw new Error(`Erro ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    setPhotosSummary(data);
    console.log('Resumo de fotos carregado:', data);

  } catch (err) {
    console.error('Erro ao carregar resumo de fotos:', err);
    setPhotosSummary(null);
  } finally {
    setLoadingStates(prev => ({ ...prev, photos: false }));
  }
}, [selectedOperations, dateRange]);

  //função para buscar fotos impressas e digitais por vendedor
const loadSellerPhotosDetail = useCallback(async (sellerId) => {
  try {
    setLoadingPhotosDetail(true);
    const operationForMetrics = selectedOperations.includes('all') ? 'all' : selectedOperations[0];
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout
    
    const url = `${API_BASE_URL}/seller-photos-detail?sellerId=${sellerId}&operation=${operationForMetrics}&startDate=${dateRange.start}&endDate=${dateRange.end}`;
    console.log('URL:', url);
    
    const response = await authenticatedFetch(url, {
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Erro na resposta:', response.status, errorText);
      throw new Error(`Erro ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✅ Detalhes de fotos carregados:', data);
    setSellerPhotosDetail(data);

  } catch (err) {
    if (err.name === 'AbortError') {
      console.error('⏱️ Timeout: A requisição demorou mais de 30 segundos');
    } else {
      console.error('❌ Erro ao carregar detalhes de fotos:', err);
    }
    setSellerPhotosDetail(null);
  } finally {
    setLoadingPhotosDetail(false);
  }
}, [selectedOperations, dateRange]);

// Função para carregar dados de vendas por hora (com cache)
const loadHourlyData = useCallback(async () => {
  try {
    setLoadingStates(prev => ({ ...prev, hourly: true }));
    const operationForMetrics = selectedOperations.includes('all') ? 'all' : selectedOperations[0];
    
    const cacheKey = `hourly_${operationForMetrics}_${dateRange.start}_${dateRange.end}`;
    const cachedData = localStorage.getItem(cacheKey);
    const cacheTimestamp = localStorage.getItem(`${cacheKey}_timestamp`);
    const now = new Date().getTime();
    const cacheAge = now - (cacheTimestamp || 0);
    const cacheValid = cachedData && cacheAge < 3600000;
    
    if (cacheValid) {
      console.log('Usando dados de horário em cache');
      const parsed = JSON.parse(cachedData);
      setHourlyData(parsed.hourlyData || []);
      return;
    }

    console.log('Carregando dados de vendas por hora com comparação...');
    
    const response = await authenticatedFetch(
      `${API_BASE_URL}/hourly-sales-comparison?operation=${operationForMetrics}&startDate=${dateRange.start}&endDate=${dateRange.end}`
    );

    if (!response.ok) {
      throw new Error(`Erro ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    try {
      localStorage.setItem(cacheKey, JSON.stringify(data));
      localStorage.setItem(`${cacheKey}_timestamp`, now.toString());
      console.log('Dados de horário salvos em cache');
    } catch (cacheError) {
      console.warn('Erro ao salvar cache de horário:', cacheError);
    }
    
    setHourlyData(data.hourlyData || []);
    console.log('Dados por hora carregados:', data.hourlyData?.length || 0);

  } catch (err) {
    console.error('Erro ao carregar dados por hora:', err);
    setHourlyData([]);
  } finally {
    setLoadingStates(prev => ({ ...prev, hourly: false }));
  }
}, [selectedOperations, dateRange]);

const loadSellerHourlyData = useCallback(async (sellerId) => {
  try {
    setLoadingSellerHourly(true);
    const operationForMetrics = selectedOperations.includes('all') ? 'all' : selectedOperations[0];
    
    console.log('Carregando vendas por hora do vendedor:', sellerId);
    
    const response = await authenticatedFetch(
      `${API_BASE_URL}/seller-hourly-sales?sellerId=${sellerId}&operation=${operationForMetrics}&startDate=${dateRange.start}&endDate=${dateRange.end}`
    );

    if (!response.ok) {
      throw new Error(`Erro ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    setSellerHourlyData(data);
    console.log('Dados horários do vendedor carregados');

  } catch (err) {
    console.error('Erro ao carregar dados horários do vendedor:', err);
    setSellerHourlyData(null);
  } finally {
    setLoadingSellerHourly(false);
  }
}, [selectedOperations, dateRange]);

  // Função para limpar cache antigo quando o localStorage estiver cheio
  const clearOldCache = () => {
    try {
      // Encontrar e remover entradas de cache mais antigas
      const keysToRemove = [];
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith('dashboard_')) {
          keysToRemove.push({
            key,
            timestamp: parseInt(localStorage.getItem(`${key}_timestamp`) || '0')
          });
        }
      }
      
      // Ordenar por timestamp (mais antigos primeiro)
      keysToRemove.sort((a, b) => a.timestamp - b.timestamp);
      
      // Remover os 50% mais antigos
      const removeCount = Math.ceil(keysToRemove.length / 2);
      for (let i = 0; i < removeCount; i++) {
        localStorage.removeItem(keysToRemove[i].key);
        localStorage.removeItem(`${keysToRemove[i].key}_timestamp`);
      }
      
      console.log(`Cache limpo: ${removeCount} entradas removidas`);
    } catch (err) {
      console.error('Erro ao limpar cache:', err);
    }
  };

const getSellerComparison = useCallback(async (sellerId, period) => {
  try {
    const operationForMetrics = selectedOperations.includes('all') ? 'all' : selectedOperations[0];
    
    // Calcular datas de comparação
    let compareStartDate, compareEndDate;
    const currentStart = new Date(dateRange.start);
    const currentEnd = new Date(dateRange.end);
    const daysDiff = Math.ceil((currentEnd - currentStart) / (1000 * 60 * 60 * 24));
    
    if (period === 'previous_day') {
      compareStartDate = new Date(currentStart.getTime() - 24 * 60 * 60 * 1000);
      compareEndDate = new Date(currentEnd.getTime() - 24 * 60 * 60 * 1000);
    } else if (period === 'previous_month') {
      compareStartDate = new Date(currentStart);
      compareStartDate.setMonth(compareStartDate.getMonth() - 1);
      compareEndDate = new Date(currentEnd);
      compareEndDate.setMonth(compareEndDate.getMonth() - 1);
    } else { // previous_year
      compareStartDate = new Date(currentStart);
      compareStartDate.setFullYear(compareStartDate.getFullYear() - 1);
      compareEndDate = new Date(currentEnd);
      compareEndDate.setFullYear(compareEndDate.getFullYear() - 1);
    }
    
    const formatDate = (date) => date.toISOString().split('T')[0];
    
    const response = await authenticatedFetch(
      `${API_BASE_URL}/seller-comparison?sellerId=${sellerId}&operation=${operationForMetrics}&startDate=${formatDate(compareStartDate)}&endDate=${formatDate(compareEndDate)}`
    );
    
    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch (err) {
    console.error('Erro ao buscar comparação:', err);
    return null;
  }
}, [selectedOperations, dateRange]);

  // Função para carregar ranking de operações (com cache)
const loadOperationsRanking = useCallback(async () => {
  try {
    // Criar chave de cache para o ranking
    const cacheKey = `operations_ranking_${dateRange.start}_${dateRange.end}`;
    const cachedRanking = localStorage.getItem(cacheKey);
    const cacheTimestamp = localStorage.getItem(`${cacheKey}_timestamp`);
    const now = new Date().getTime();
    const cacheAge = now - (cacheTimestamp || 0);
    const cacheValid = cachedRanking && cacheAge < 3600000; // Cache válido por 1 hora
    
    if (cacheValid) {
      console.log('Usando ranking em cache');
      setOperationsRanking(JSON.parse(cachedRanking));
      return;
    }
    
    const response = await authenticatedFetch(`${API_BASE_URL}/operations-ranking?startDate=${dateRange.start}&endDate=${dateRange.end}`);
    if (response.ok) {
      const ranking = await response.json();
      setOperationsRanking(ranking);
      
      // Salvar no cache
      try {
        localStorage.setItem(cacheKey, JSON.stringify(ranking));
        localStorage.setItem(`${cacheKey}_timestamp`, now.toString());
      } catch (cacheError) {
        console.warn('Erro ao salvar cache de ranking:', cacheError);
      }
    }
  } catch (err) {
    console.error('Erro ao carregar ranking de operações:', err);
  }
}, [dateRange]);

const loadPhotographersPerformance = useCallback(async () => {
  console.log('🔍 Carregando fotógrafos...', { selectedOperations, dateRange });
  try {
    setLoadingStates(prev => ({ ...prev, photographers: true }));
    const ops = selectedOperations.includes('all') || selectedOperations.length === 0 
      ? 'all' 
      : selectedOperations[0];
    
    console.log('📞 Fazendo request para:', `http://localhost:3001/api/photographers-performance?operation=${ops}&startDate=${dateRange.start}&endDate=${dateRange.end}`);
    
    const response = await authenticatedFetch(
      `http://localhost:3001/api/photographers-performance?operation=${ops}&startDate=${dateRange.start}&endDate=${dateRange.end}`
    );
    const data = await response.json();
    
    console.log('✅ Fotógrafos recebidos:', data);
    setPhotographersRanking(data);
  } catch (error) {
    console.error('❌ Erro ao carregar fotógrafos:', error);
  } finally {
    setLoadingStates(prev => ({ ...prev, photographers: false }));
  }
}, [selectedOperations, dateRange]);

const loadEditorsPerformance = useCallback(async () => {
  try {
    const ops = selectedOperations.includes('all') || selectedOperations.length === 0 
      ? 'all' 
      : selectedOperations[0];
    
    const response = await authenticatedFetch(
      `http://localhost:3001/api/editors-performance?operation=${ops}&startDate=${dateRange.start}&endDate=${dateRange.end}`
    );
    const data = await response.json();
    setEditorsRanking(data);
  } catch (error) {
    console.error('Erro ao carregar editores:', error);
  }
}, [selectedOperations, dateRange]);
  // Handlers para seleção múltipla
  const handleOperationToggle = (operationId) => {
    if (operationId === 'all') {
      setSelectedOperations(['all']);
    } else {
      setSelectedOperations(prev => {
        const newSelection = prev.filter(id => id !== 'all'); // Remove 'all' se existir
        
        if (newSelection.includes(operationId)) {
          // Remove se já está selecionado
          const updated = newSelection.filter(id => id !== operationId);
          return updated.length === 0 ? ['all'] : updated; // Se vazio, volta para 'all'
        } else {
          // Adiciona se não está selecionado
          return [...newSelection, operationId];
        }
      });
    }
  };

  const [appliedFilters, setAppliedFilters] = useState({
  operations: ['all'],
  dateRange: { start: getTodayDate(), end: getTodayDate() }
});

  const handleSelectAll = () => {
    const allOperationIds = operations.filter(op => op.id !== 'all').map(op => op.id);
    setSelectedOperations(selectedOperations.length === allOperationIds.length ? ['all'] : allOperationIds);
  };

  const handleDeselectAll = () => {
    setSelectedOperations(['all']);
  };

 useEffect(() => {
  if (operations.length > 0 && isInitialLoad) {
    // 🔥 LIMPAR CACHE FORÇADAMENTE
    Object.keys(localStorage)
      .filter(key => key.startsWith('dashboard_') || key.startsWith('comparison_') || key.startsWith('hourly_') || key.startsWith('operations_ranking_'))
      .forEach(key => {
        localStorage.removeItem(key);
        localStorage.removeItem(key + '_timestamp');
      });
    
    loadDashboardData();
    setIsInitialLoad(false);
    loadComparisonData();
    loadBestDay();
    loadPhotosSummary();
    loadHourlyData();
   
  }
}, [operations.length, isInitialLoad, loadDashboardData, loadHourlyData, loadComparisonData, loadBestDay, loadPhotosSummary, loadPhotographersPerformance, loadEditorsPerformance]);

  const handleApplyFilters = async() => {
  setAppliedFilters({
    operations: selectedOperations,
    dateRange: dateRange
  });
  
  // Mostrar indicador de carregamento
  setIsManualSelection(true);
  setLoading(true);
  setLoadingStates(prev => ({ ...prev, dashboard: true }));
  
  // Carregar dados com os novos filtros
  await Promise.all([
    loadDashboardData(),
    loadHourlyData(),
    loadComparisonData(),
    loadBestDay(),
    loadPhotosSummary(),
    loadPhotographersPerformance(),
    loadEditorsPerformance(),
    fetchOperationsComparison(),
    fetchPaxStats(),
    fetchRevenueStats()
  ]);
  
  setLoading(false);
};
  // Cleanup ao desmontar componente
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  
  // Preparar dados para exibição
  const metrics = dashboardData?.metrics || {};
  const photoTypes = dashboardData?.photoTypes || [];
  const sellersRanking = dashboardData?.sellersRanking || [];  
  const comparison = dashboardData?.comparison || {};

// Verificar se o nome do campo está diferente
if (dashboardData) {
}

  // Preparar dados para o gráfico de vendedores por receita
  const totalRevenue = sellersRanking.reduce((sum, seller) => sum + (parseFloat(seller.totalRevenue) || 0), 0);
  const sellerRevenueData = sellersRanking
    .sort((a, b) => (parseFloat(b.totalRevenue) || 0) - (parseFloat(a.totalRevenue) || 0))
    .slice(0, 8) // Mostrar apenas top 8 para não ficar muito poluído
    .map(seller => ({
      name: seller.sellerName,
      value: totalRevenue > 0 ? Math.round(((parseFloat(seller.totalRevenue) || 0) / totalRevenue) * 100 * 10) / 10 : 0,
      revenue: parseFloat(seller.totalRevenue) || 0,
      sales: seller.totalSales || 0
    }));

    // 🔍 DEBUG
  const COLORS = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#38a169', '#ed8936', '#319795', '#9f7aea'];

  // Função para obter texto do seletor múltiplo
  const getMultiSelectText = () => {
    if (selectedOperations.includes('all')) {
      return 'Todas as Operações';
    }
    if (selectedOperations.length === 1) {
      const op = operations.find(o => o.id === selectedOperations[0]);
      return op ? op.name : 'Selecionada';
    }
    return `${selectedOperations.length} selecionadas`;
  };

  // Debug: log dos dados carregados
  useEffect(() => {
    if (dashboardData) {
      console.log('Dashboard data loaded:', dashboardData);
    }
  }, [dashboardData]);

  // Carregar dados de horário quando filtros mudarem
  useEffect(() => {
    if (operations.length > 0 && !isInitialLoad) {
      loadHourlyData();
    }
}, [debouncedOperations, debouncedDateRange, operations.length, isInitialLoad, loadHourlyData]);

const [monthlyComparison, setMonthlyComparison] = useState(null);
// Buscar comparativo mensal
const fetchMonthlyComparison = async () => {
  try {
    // dateRange.start e dateRange.end já são strings no formato correto
    const startDate = typeof dateRange.start === 'string' 
      ? dateRange.start 
      : dateRange.start.toISOString().split('T')[0];
    
    const endDate = typeof dateRange.end === 'string' 
      ? dateRange.end 
      : dateRange.end.toISOString().split('T')[0];
    
    // Usar selectedOperations (array) - pega o primeiro ou 'all'
    const operation = selectedOperations.length === 1 ? selectedOperations[0] : 'all';
    
    const params = new URLSearchParams({
      operation: operation,
      startDate: startDate,
      endDate: endDate
    });

    console.log('🔍 Buscando comparativo mensal...', { operation, startDate, endDate });
    const response = await authenticatedFetch(`http://localhost:3001/api/monthly-comparison?${params}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    setMonthlyComparison(data);
    console.log('✅ Comparativo mensal carregado:', data);
  } catch (error) {
    console.error('❌ Erro ao buscar comparativo mensal:', error);
    setMonthlyComparison(null);
  }
};

// Buscar comparativo de operações
const fetchOperationsComparison = async () => {
  try {
    const params = new URLSearchParams({
      startDate: dateRange.start,
      endDate: dateRange.end
    });

    console.log('🏢 Buscando comparativo de operações...');
    const response = await authenticatedFetch(`http://localhost:3001/api/operations-comparison?${params}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    setOperationsComparison(data);
    console.log('✅ Comparativo de operações carregado:', data);
  } catch (error) {
    console.error('❌ Erro ao buscar comparativo de operações:', error);
    setOperationsComparison([]);
  }
};
// Função para pegar dados da operação selecionada do comparativo de operações
const getSelectedOperationData = () => {
  if (!operationsComparison || operationsComparison.length === 0) {
    return null;
  }

  // Se for "all", somar todas as operações
  if (selectedOperations.length === 0 || selectedOperations.includes('all')) {
    const totals = operationsComparison.reduce((acc, op) => {
      return {
        current: {
          revenue: acc.current.revenue + op.current.revenue,
          orders: acc.current.orders + op.current.orders
        },
        lastMonth: {
          revenue: acc.lastMonth.revenue + op.lastMonth.revenue,
          orders: acc.lastMonth.orders + op.lastMonth.orders
        }
      };
    }, {
      current: { revenue: 0, orders: 0 },
      lastMonth: { revenue: 0, orders: 0 }
    });

    const difference = totals.current.revenue - totals.lastMonth.revenue;
    const percentChange = totals.lastMonth.revenue > 0 
      ? ((difference / totals.lastMonth.revenue) * 100) 
      : 0;
    const progressPercent = totals.lastMonth.revenue > 0 
      ? Math.min((totals.current.revenue / totals.lastMonth.revenue) * 100, 100)
      : 0;

    // Calcular dias restantes
    const today = new Date(dateRange.end);
    const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const daysRemaining = Math.max(0, lastDayOfMonth - today.getDate());
    const remaining = totals.lastMonth.revenue - totals.current.revenue;
    const dailyTarget = daysRemaining > 0 && remaining > 0 ? remaining / daysRemaining : 0;

    return {
      current: totals.current,
      lastMonth: totals.lastMonth,
      comparison: {
        difference,
        percentChange,
        progressPercent,
        isPositive: difference >= 0,
        hasLastMonthData: totals.lastMonth.revenue > 0
      },
      timeline: {
        daysRemaining,
        dailyTarget
      }
    };
  }

  // Se for uma operação específica, buscar ela
  const operationId = parseInt(selectedOperations[0]);
  const operationData = operationsComparison.find(op => op.operation_id === operationId);
  
  return operationData || null;
};

const refreshAllData = useCallback(() => {
  console.log('🔄 Atualizando dados automaticamente...');
  
  loadDashboardData();
  loadHourlyData();
  loadComparisonData();
  loadBestDay();
  loadPhotosSummary();
  loadPhotographersPerformance();
  loadEditorsPerformance();
  fetchOperationsComparison();
  
  setLastUpdate(new Date());
}, []);

// Auto-refresh com rodízio de operações a cada minuto
useEffect(() => {
  if (!autoRefreshEnabled) {
    return;
  }
  const interval = setInterval(() => {
    console.log('🔄 Atualizando dados automaticamente...');
    
    // Pegar todas as operações disponíveis
    const allOperations = operations.map(op => op.id.toString());
    
    if (allOperations.length === 0) return;
    
    // Calcular próxima operação (rodízio)
    const nextIndex = (currentOperationIndex + 1) % allOperations.length;
    const nextOperation = allOperations[nextIndex];
    
    console.log(`📍 Mudando para operação ${nextIndex + 1}/${allOperations.length}: ${operations[nextIndex]?.name}`);
    
    // Atualizar operação selecionada
    setSelectedOperations([nextOperation]);
    setCurrentOperationIndex(nextIndex);
    setIsManualSelection(false);
    
    // Atualizar o dateRange aplicado para forçar reload
    setAppliedFilters({
      operations: [nextOperation],
      dateRange: dateRange
    });
    
    // Recarregar dados
    setLoading(true);
    setLoadingStates(prev => ({ ...prev, dashboard: true }));
    loadDashboardData();
    loadHourlyData();
    loadComparisonData();
    loadBestDay();
    loadPhotosSummary();
    loadPhotographersPerformance();
    loadEditorsPerformance();
    fetchOperationsComparison();
    
    setLastUpdate(new Date());
  }, 250000);

  return () => clearInterval(interval);
}, [autoRefreshEnabled, currentOperationIndex, operations, dateRange]);

// Componente Modal do Vendedor
const SellerModal = () => {
  const [comparisonData, setComparisonData] = useState(null);
  const [loadingComparison, setLoadingComparison] = useState(false);

  useEffect(() => {
    if (selectedSeller && showSellerModal) {
      setLoadingComparison(true);
      getSellerComparison(selectedSeller.photographer_id, comparisonPeriod)
        .then(data => {
          setComparisonData(data);
          setLoadingComparison(false);
        });
    }
  }, [selectedSeller, comparisonPeriod, showSellerModal]);

  if (!showSellerModal || !selectedSeller) return null;

  const calculateChange = (current, previous) => {
    if (!previous || previous === 0) return 0;
    return Math.round(((current - previous) / previous) * 100);
  };

  const current = {
    sales: selectedSeller.totalSales || 0,
    revenue: parseFloat(selectedSeller.totalRevenue || 0),
    photos: selectedSeller.totalPhotos || 0,
    avgTicket: selectedSeller.avgTicket || 0
  };

  const previous = comparisonData || {
    sales: 0,
    revenue: 0,
    photos: 0,
    avgTicket: 0
  };

  const periodLabels = {
    'previous_day': 'Dia Anterior',
    'previous_month': 'Mês Anterior',
    'previous_year': 'Ano Anterior'
  };


  return (
    <>
      {/* Overlay */}
      <div 
        onClick={() => setShowSellerModal(false)}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          zIndex: 9998,
          animation: 'fadeIn 0.2s ease'
        }}
      />
      
      {/* Modal */}
      <div style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        background: 'white',
        borderRadius: '16px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        zIndex: 9999,
        width: '90%',
        maxWidth: '1200px',
        maxHeight: '90vh',
        overflow: 'auto',
        animation: 'slideUp 0.3s ease'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.5rem',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          background: 'white',
          borderRadius: '16px 16px 0 0',
          zIndex: 1
        }}>
          <div>
            <h2 style={{ margin: 0, color: '#2d3748', fontSize: '1.5rem' }}>
              {selectedSeller.sellerName}
            </h2>
            <p style={{ margin: '0.25rem 0 0 0', color: '#718096', fontSize: '0.875rem' }}>
              Performance detalhada do vendedor
            </p>
          </div>
          <button
            onClick={() => setShowSellerModal(false)}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer',
              color: '#718096',
              padding: '0.5rem',
              lineHeight: 1
            }}
          >
            ×
          </button>
        </div>

        {/* Seletor de Período de Comparação */}
        <div style={{
          padding: '1rem 1.5rem',
          background: '#f7fafc',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '0.875rem', color: '#718096', marginRight: '0.5rem' }}>
            Comparar com:
          </span>
          {Object.entries(periodLabels).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setComparisonPeriod(key)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                border: 'none',
                background: comparisonPeriod === key ? '#0092ff' : 'white',
                color: comparisonPeriod === key ? 'white' : '#2d3748',
                fontSize: '0.875rem',
                cursor: 'pointer',
                fontWeight: comparisonPeriod === key ? '600' : '400',
                transition: 'all 0.2s',
                boxShadow: comparisonPeriod === key ? '0 2px 8px rgba(102, 126, 234, 0.3)' : 'none'
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Conteúdo */}
        <div style={{ padding: '1.5rem' }}>
          {loadingComparison ? (
            <div style={{ 
              padding: '3rem', 
              textAlign: 'center',
              color: '#718096'
            }}>
              <LoadingSpinner />
              <div style={{ marginTop: '1rem' }}>Carregando comparação...</div>
            </div>
          ) : (
            <>
              {/* Cards de Indicadores */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1rem',
                marginBottom: '2rem'
              }}>
                {/* Vendas */}
                <div style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  color: 'white'
                }}>
                  <div style={{ fontSize: '0.875rem', opacity: 0.9, marginBottom: '0.5rem' }}>
                    Vendas
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.25rem' }}>
                    {current.sales}
                  </div>
                  <div style={{ fontSize: '0.875rem', opacity: 0.8, marginBottom: '0.75rem' }}>
                    Período atual
                  </div>
                  <div style={{
                    paddingTop: '0.75rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.2)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                        {periodLabels[comparisonPeriod]}
                      </div>
                      <div style={{ fontSize: '1.25rem', fontWeight: '600' }}>
                        {previous.sales}
                      </div>
                    </div>
                    <div style={{
                      padding: '0.375rem 0.75rem',
                      background: 'rgba(255, 255, 255, 0.2)',
                      borderRadius: '6px',
                      fontWeight: '700',
                      fontSize: '1rem'
                    }}>
                      {calculateChange(current.sales, previous.sales) >= 0 ? '↑' : '↓'} 
                      {Math.abs(calculateChange(current.sales, previous.sales))}%
                    </div>
                  </div>
                </div>

                {/* Receita */}
                <div style={{
                  background: 'linear-gradient(135deg, #38a169 0%, #2f855a 100%)',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  color: 'white'
                }}>
                  <div style={{ fontSize: '0.875rem', opacity: 0.9, marginBottom: '0.5rem' }}>
                    Receita
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.25rem' }}>
                    R$ {(current.revenue / 1000).toFixed(1)}k
                  </div>
                  <div style={{ fontSize: '0.875rem', opacity: 0.8, marginBottom: '0.75rem' }}>
                    R$ {current.revenue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                  </div>
                  <div style={{
                    paddingTop: '0.75rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.2)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                        {periodLabels[comparisonPeriod]}
                      </div>
                      <div style={{ fontSize: '1.25rem', fontWeight: '600' }}>
                        R$ {(previous.revenue / 1000).toFixed(1)}k
                      </div>
                    </div>
                    <div style={{
                      padding: '0.375rem 0.75rem',
                      background: 'rgba(255, 255, 255, 0.2)',
                      borderRadius: '6px',
                      fontWeight: '700',
                      fontSize: '1rem'
                    }}>
                      {calculateChange(current.revenue, previous.revenue) >= 0 ? '↑' : '↓'} 
                      {Math.abs(calculateChange(current.revenue, previous.revenue))}%
                    </div>
                  </div>
                </div>

                {/* Fotos */}
                <div style={{
                  background: 'linear-gradient(135deg, #319795 0%, #2c7a7b 100%)',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  color: 'white'
                }}>
                  <div style={{ fontSize: '0.875rem', opacity: 0.9, marginBottom: '0.5rem' }}>
                    Fotos
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.25rem' }}>
                    {current.photos}
                  </div>
                  <div style={{ fontSize: '0.875rem', opacity: 0.8, marginBottom: '0.75rem' }}>
                    Período atual
                  </div>
                  <div style={{
                    paddingTop: '0.75rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.2)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                        {periodLabels[comparisonPeriod]}
                      </div>
                      <div style={{ fontSize: '1.25rem', fontWeight: '600' }}>
                        {previous.photos}
                      </div>
                    </div>
                    <div style={{
                      padding: '0.375rem 0.75rem',
                      background: 'rgba(255, 255, 255, 0.2)',
                      borderRadius: '6px',
                      fontWeight: '700',
                      fontSize: '1rem'
                    }}>
                      {calculateChange(current.photos, previous.photos) >= 0 ? '↑' : '↓'} 
                      {Math.abs(calculateChange(current.photos, previous.photos))}%
                    </div>
                  </div>
                </div>

                {/* Ticket Médio */}
                <div style={{
                  background: 'linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  color: 'white'
                }}>
                  <div style={{ fontSize: '0.875rem', opacity: 0.9, marginBottom: '0.5rem' }}>
                    Ticket Médio
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.25rem' }}>
                    R$ {current.avgTicket.toFixed(0)}
                  </div>
                  <div style={{ fontSize: '0.875rem', opacity: 0.8, marginBottom: '0.75rem' }}>
                    R$ {current.avgTicket.toFixed(2)}
                  </div>
                  <div style={{
                    paddingTop: '0.75rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.2)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                        {periodLabels[comparisonPeriod]}
                      </div>
                      <div style={{ fontSize: '1.25rem', fontWeight: '600' }}>
                        R$ {previous.avgTicket.toFixed(0)}
                      </div>
                    </div>
                    <div style={{
                      padding: '0.375rem 0.75rem',
                      background: 'rgba(255, 255, 255, 0.2)',
                      borderRadius: '6px',
                      fontWeight: '700',
                      fontSize: '1rem'
                    }}>
                      {calculateChange(current.avgTicket, previous.avgTicket) >= 0 ? '↑' : '↓'} 
                      {Math.abs(calculateChange(current.avgTicket, previous.avgTicket))}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Gráfico de Vendas por Hora */}
              <div style={{
                background: '#f7fafc',
                borderRadius: '12px',
                padding: '1.5rem',
                marginBottom: '2rem'
              }}>
                <h3 style={{ 
                  margin: '0 0 1rem 0', 
                  color: '#2d3748',
                  fontSize: '1.125rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                 Vendas por Hora do Dia
                </h3>
                
                {loadingSellerHourly ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#718096' }}>
                    <LoadingSpinner />
                    <div style={{ marginTop: '1rem' }}>Carregando gráfico...</div>
                  </div>
                ) : sellerHourlyData && sellerHourlyData.hourlyData ? (
                  <>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart 
                        data={sellerHourlyData.hourlyData.filter(h => h.hourNumber >= 8 || h.hourNumber === 0)}
                        margin={{ top: 10, right: 30, left: 10, bottom: 30 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis 
                          dataKey="hour" 
                          stroke="#a0aec0"
                          tick={{ fontSize: 11, fill: '#718096' }}
                          tickLine={false}
                          axisLine={{ stroke: '#e2e8f0' }}
                        />
                        <YAxis 
                          stroke="#a0aec0"
                          tick={{ fontSize: 11, fill: '#718096' }}
                          tickLine={false}
                          axisLine={{ stroke: '#e2e8f0' }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            background: 'white', 
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px',
                            padding: '12px'
                          }}
                          formatter={(value, name) => {
                            if (name === 'sales') {
                              return [`${value} ${value === 1 ? 'venda' : 'vendas'}`, 'Vendas'];
                            }
                            return [value, name];
                          }}
                          labelFormatter={(hour) => `Horário: ${hour}`}
                        />
                        <Bar 
                          dataKey="sales" 
                          fill="#0092ff" 
                          radius={[4, 4, 0, 0]}
                          name="sales"
                        />
                      </BarChart>
                    </ResponsiveContainer>

                    {/* Estatísticas do gráfico */}
                    <div style={{
                      marginTop: '1rem',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                      gap: '1rem',
                      padding: '1rem',
                      background: 'white',
                      borderRadius: '8px'
                    }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ color: '#718096', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                          Horário de Pico
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#667eea' }}>
                          {sellerHourlyData.peakHour?.hour || '--'}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#a0aec0' }}>
                          {sellerHourlyData.peakHour?.sales || 0} vendas
                        </div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ color: '#718096', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                          Horas Ativas
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#38a169' }}>
                          {sellerHourlyData.totalHoursActive || 0}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#a0aec0' }}>
                          de 24 horas
                        </div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ color: '#718096', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                          Receita por Hora
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#ed8936' }}>
                          R$ {(sellerHourlyData.hourlyData.reduce((sum, h) => sum + h.revenue, 0) / sellerHourlyData.totalHoursActive).toFixed(0)}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#a0aec0' }}>
                          média
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#a0aec0' }}>
                    Sem dados de vendas por hora disponíveis
                  </div>
                )}
              </div>
                {/* Detalhes de Fotos por Tipo */}
              <div style={{
                background: '#f7fafc',
                borderRadius: '12px',
                padding: '1.5rem',
                marginBottom: '2rem'
              }}>
                <h3 style={{ 
                  margin: '0 0 1rem 0', 
                  color: '#2d3748',
                  fontSize: '1.125rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  Distribuição de Fotos
                </h3>
                
                {loadingPhotosDetail ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#718096' }}>
                    <LoadingSpinner />
                    <div style={{ marginTop: '1rem' }}>Carregando detalhes...</div>
                  </div>
                ) : sellerPhotosDetail ? (
                  <div style={{
                    background: 'white',
                    borderRadius: '8px',
                    padding: '1rem'
                  }}>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={sellerPhotosDetail.photoTypes.map(pt => ({
                            name: pt.type,
                            value: pt.quantity,
                            totalValue: pt.totalValue,
                            avgPrice: pt.avgPrice
                          }))}
                          cx="50%"
                          cy="50%"
                          innerRadius={70}
                          outerRadius={110}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {sellerPhotosDetail.photoTypes.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={entry.type === 'Foto Digital' ? '#027fe9' : 
                                    entry.type === 'Foto Impressa' ? '#24b694' : 
                                    '#a0aec0'} 
                            />
                          ))}
                        </Pie>
                        <Tooltip 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <div style={{
                                  background: 'white',
                                  padding: '1rem',
                                  borderRadius: '8px',
                                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                                  border: '1px solid #e2e8f0'
                                }}>
                                  <div style={{ fontWeight: 'bold', marginBottom: '0.5rem', color: '#2d3748' }}>
                                    {data.name === 'Foto Digital' ? '💾' : data.name === 'Foto Impressa' ? '🖨️' : '📷'} {data.name}
                                  </div>
                                  <div style={{ color: '#667eea', fontWeight: '600', fontSize: '1.25rem', marginBottom: '0.5rem' }}>
                                    {data.value} fotos
                                  </div>
                                  <div style={{ color: '#38a169', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                                    Valor Total: R$ {data.totalValue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                                  </div>
                                  <div style={{ color: '#718096', fontSize: '0.875rem' }}>
                                    Preço médio: R$ {Number(data?.avgPrice ?? 0).toFixed(2)}
                                  </div>
                                  <div style={{
                                    marginTop: '0.5rem',
                                    paddingTop: '0.5rem',
                                    borderTop: '1px solid #e2e8f0',
                                    fontSize: '0.875rem',
                                    color: '#667eea',
                                    fontWeight: '600'
                                  }}>
                                    {((data.value / sellerPhotosDetail.summary.totalPhotos) * 100).toFixed(1)}% do total
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>

                    <div style={{
                      marginTop: '1rem',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                      gap: '0.75rem',
                      fontSize: '0.875rem'
                    }}>
                      <div style={{ textAlign: 'center', padding: '0.75rem', background: '#f7fafc', borderRadius: '8px' }}>
                        <div style={{ color: '#718096', fontSize: '0.7rem', marginBottom: '0.25rem' }}>
                          Total Fotos
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#2d3748' }}>
                          {sellerPhotosDetail.summary.totalPhotos}
                        </div>
                      </div>
                      <div style={{ textAlign: 'center', padding: '0.75rem', background: '#f7fafc', borderRadius: '8px' }}>
                        <div style={{ color: '#718096', fontSize: '0.7rem', marginBottom: '0.25rem' }}>
                          Valor Total
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#38a169' }}>
                          R$ {(sellerPhotosDetail.summary.totalValue / 1000).toFixed(1)}k
                        </div>
                      </div>
                      <div style={{ textAlign: 'center', padding: '0.75rem', background: '#eef2ff', borderRadius: '8px' }}>
                        <div style={{ color: '#667eea', fontSize: '0.7rem', marginBottom: '0.25rem' }}>
                          💾 Digital
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#667eea' }}>
                          {sellerPhotosDetail.summary.digitalPhotos}
                        </div>
                      </div>
                      <div style={{ textAlign: 'center', padding: '0.75rem', background: '#fff5f5', borderRadius: '8px' }}>
                        <div style={{ color: '#f5576c', fontSize: '0.7rem', marginBottom: '0.25rem' }}>
                          🖨️ Impressa
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#f5576c' }}>
                          {sellerPhotosDetail.summary.printedPhotos}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#a0aec0' }}>
                    Sem dados de fotos disponíveis
                  </div>
                )}
              </div>
              {/* Tabela Comparativa (mantém a mesma) */}
              <div style={{
                background: '#f7fafc',
                borderRadius: '12px',
                padding: '1.5rem'
              }}>
                <h3 style={{ 
                  margin: '0 0 1rem 0', 
                  color: '#2d3748',
                  fontSize: '1.125rem'
                }}>
                  Comparação Detalhada
                </h3>
                
                <div style={{
                  background: 'white',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  border: '1px solid #e2e8f0'
                }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#f7fafc' }}>
                        <th style={{ 
                          padding: '1rem', 
                          textAlign: 'left',
                          color: '#718096',
                          fontSize: '0.875rem',
                          fontWeight: '600'
                        }}>
                          Métrica
                        </th>
                        <th style={{ 
                          padding: '1rem', 
                          textAlign: 'right',
                          color: '#718096',
                          fontSize: '0.875rem',
                          fontWeight: '600'
                        }}>
                          Período Atual
                        </th>
                        <th style={{ 
                          padding: '1rem', 
                          textAlign: 'right',
                          color: '#718096',
                          fontSize: '0.875rem',
                          fontWeight: '600'
                        }}>
                          {periodLabels[comparisonPeriod]}
                        </th>
                        <th style={{ 
                          padding: '1rem', 
                          textAlign: 'right',
                          color: '#718096',
                          fontSize: '0.875rem',
                          fontWeight: '600'
                        }}>
                          Variação
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '1rem', color: '#2d3748', fontWeight: '500' }}>
                          Receita Total
                        </td>
                        <td style={{ padding: '1rem', textAlign: 'right', color: '#2d3748', fontWeight: '600' }}>
                          R$ {current.revenue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                        </td>
                        <td style={{ padding: '1rem', textAlign: 'right', color: '#718096' }}>
                          R$ {previous.revenue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                        </td>
                        <td style={{ 
                          padding: '1rem', 
                          textAlign: 'right',
                          color: calculateChange(current.revenue, previous.revenue) >= 0 ? '#38a169' : '#e53e3e',
                          fontWeight: '700'
                        }}>
                          {calculateChange(current.revenue, previous.revenue) >= 0 ? '↑' : '↓'} 
                          {Math.abs(calculateChange(current.revenue, previous.revenue))}%
                        </td>
                      </tr>
                      
                      <tr style={{ borderTop: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '1rem', color: '#2d3748', fontWeight: '500' }}>
                          Total de Vendas
                        </td>
                        <td style={{ padding: '1rem', textAlign: 'right', color: '#2d3748', fontWeight: '600' }}>
                          {current.sales}
                        </td>
                        <td style={{ padding: '1rem', textAlign: 'right', color: '#718096' }}>
                          {previous.sales}
                        </td>
                        <td style={{ 
                          padding: '1rem', 
                          textAlign: 'right',
                          color: calculateChange(current.sales, previous.sales) >= 0 ? '#38a169' : '#e53e3e',
                          fontWeight: '700'
                        }}>
                          {calculateChange(current.sales, previous.sales) >= 0 ? '↑' : '↓'} 
                          {Math.abs(calculateChange(current.sales, previous.sales))}%
                        </td>
                      </tr>

                      <tr style={{ borderTop: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '1rem', color: '#2d3748', fontWeight: '500' }}>
                          Fotos Vendidas
                        </td>
                        <td style={{ padding: '1rem', textAlign: 'right', color: '#2d3748', fontWeight: '600' }}>
                          {current.photos}
                        </td>
                        <td style={{ padding: '1rem', textAlign: 'right', color: '#718096' }}>
                          {previous.photos}
                        </td>
                        <td style={{ 
                          padding: '1rem', 
                          textAlign: 'right',
                          color: calculateChange(current.photos, previous.photos) >= 0 ? '#38a169' : '#e53e3e',
                          fontWeight: '700'
                        }}>
                          {calculateChange(current.photos, previous.photos) >= 0 ? '↑' : '↓'} 
                          {Math.abs(calculateChange(current.photos, previous.photos))}%
                        </td>
                      </tr>

                      <tr style={{ borderTop: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '1rem', color: '#2d3748', fontWeight: '500' }}>
                          Fotos por Venda
                        </td>
                        <td style={{ padding: '1rem', textAlign: 'right', color: '#2d3748', fontWeight: '600' }}>
                          {(current.photos / current.sales).toFixed(1)}
                        </td>
                        <td style={{ padding: '1rem', textAlign: 'right', color: '#718096' }}>
                          {(previous.photos / previous.sales).toFixed(1)}
                        </td>
                        <td style={{ 
                          padding: '1rem', 
                          textAlign: 'right',
                          color: calculateChange(
                            current.photos / current.sales, 
                            previous.photos / previous.sales
                          ) >= 0 ? '#38a169' : '#e53e3e',
                          fontWeight: '700'
                        }}>
                          {calculateChange(
                            current.photos / current.sales, 
                            previous.photos / previous.sales
                          ) >= 0 ? '↑' : '↓'} 
                          {Math.abs(calculateChange(
                            current.photos / current.sales, 
                            previous.photos / previous.sales
                          ))}%
                        </td>
                      </tr>

                      <tr style={{ borderTop: '1px solid #e2e8f0', background: '#f7fafc' }}>
                        <td style={{ padding: '1rem', color: '#2d3748', fontWeight: '600' }}>
                          Participação na Receita Total
                        </td>
                        <td colSpan="3" style={{ padding: '1rem', textAlign: 'right', color: '#667eea', fontWeight: '700', fontSize: '1.125rem' }}>
                          {((current.revenue / totalRevenue) * 100).toFixed(1)}%
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translate(-50%, -40%);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%);
          }
        }
      `}</style>
    </>
  );
};

// Função para buscar stats de PAX
const fetchPaxStats = async () => {
  try {
    const operation = selectedOperations.length === 1 ? selectedOperations[0] : 'all';
    
    const params = new URLSearchParams({
      operation: operation,
      startDate: dateRange.start,
      endDate: dateRange.end
    });

    console.log('📊 Buscando estatísticas de PAX...');
    const response = await authenticatedFetch(`http://localhost:3001/api/pax-stats?${params}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    setPaxStats(data);
    console.log('✅ PAX Stats carregado:', data);
  } catch (error) {
    console.error('❌ Erro ao buscar PAX stats:', error);
    setPaxStats(null);
  }
};

// Modal de Histórico de Métrica
const MetricHistoryModal = () => {
  if (!showMetricModal || !selectedMetric) return null;

  const getMetricValue = (data, metricType) => {
    switch(metricType) {
      case 'sales': return data.totalSales;
      case 'revenue': return data.totalRevenue;
      case 'pax': return data.totalPax;
      case 'avgTicket': return data.avgTicket;
      default: return 0;
    }
  };

  const formatMetricValue = (value, metricType) => {
    if (metricType === 'revenue' || metricType === 'avgTicket') {
      return `R$ ${value.toLocaleString('pt-BR', {minimumFractionDigits: 2})}`;
    }
    return value.toLocaleString();
  };

  return (
    <>
      {/* Overlay */}
      <div 
        onClick={() => setShowMetricModal(false)}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          zIndex: 9998,
          animation: 'fadeIn 0.2s ease'
        }}
      />
      
      {/* Modal */}
      <div style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        background: 'white',
        borderRadius: '16px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        zIndex: 9999,
        width: '90%',
        maxWidth: '1200px',
        maxHeight: '90vh',
        overflow: 'auto',
        animation: 'slideUp 0.3s ease'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.5rem',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          background: 'white',
          borderRadius: '16px 16px 0 0',
          zIndex: 1
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {selectedMetric.icon}
            </div>
            <div>
              <h2 style={{ margin: 0, color: '#2d3748', fontSize: '1.5rem' }}>
                Histórico: {selectedMetric.name}
              </h2>
              <p style={{ margin: '0.25rem 0 0 0', color: '#718096', fontSize: '0.875rem' }}>
                Valor atual: {selectedMetric.currentValue}
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowMetricModal(false)}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer',
              color: '#718096',
              padding: '0.5rem',
              lineHeight: 1
            }}
          >
            ×
          </button>
        </div>

        {/* Conteúdo */}
        <div style={{ padding: '1.5rem' }}>
          {loadingHistory ? (
            <div style={{ 
              padding: '3rem', 
              textAlign: 'center',
              color: '#718096'
            }}>
              <LoadingSpinner />
              <div style={{ marginTop: '1rem' }}>Carregando histórico...</div>
            </div>
          ) : metricHistory ? (
            <>
              {/* Gráfico Semanal */}
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ 
                  margin: '0 0 1rem 0', 
                  color: '#2d3748',
                  fontSize: '1.125rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  Últimas 8 Semanas (mesmo dia da semana)
                </h3>
                
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={[...metricHistory.weekly].reverse()}>
                    <defs>
                      <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0092ff" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#667eea" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis 
                      dataKey="label" 
                      stroke="#a0aec0"
                      tick={{ fontSize: 11, fill: '#718096' }}
                      tickLine={false}
                      axisLine={{ stroke: '#e2e8f0' }}
                    />
                    <YAxis 
                      stroke="#a0aec0"
                      tick={{ fontSize: 11, fill: '#718096' }}
                      tickLine={false}
                      axisLine={{ stroke: '#e2e8f0' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        background: 'white', 
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        padding: '12px'
                      }}
                      formatter={(value) => [formatMetricValue(value, selectedMetric.type), selectedMetric.name]}
                      labelFormatter={(label, payload) => {
                        if (payload && payload[0]) {
                          return `${payload[0].payload.date} (${payload[0].payload.dayOfWeek})`;
                        }
                        return label;
                      }}
                    />
                    <Line 
                      type="monotone"
                      dataKey={(data) => getMetricValue(data, selectedMetric.type)}
                      stroke="#667eea" 
                      strokeWidth={3}
                      dot={{ fill: '#667eea', strokeWidth: 2, r: 4, stroke: '#fff' }}
                      activeDot={{ r: 6, fill: '#667eea', stroke: '#fff', strokeWidth: 2 }}
                      fill="url(#colorMetric)"
                    />
                  </LineChart>
                </ResponsiveContainer>

                {/* Tabela Semanal */}
                <div style={{
                  marginTop: '1rem',
                  background: 'white',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  border: '1px solid #e2e8f0'
                }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#f7fafc' }}>
                        <th style={{ padding: '0.75rem', textAlign: 'left', color: '#718096', fontSize: '0.875rem', fontWeight: '600' }}>
                          Período
                        </th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', color: '#718096', fontSize: '0.875rem', fontWeight: '600' }}>
                          Data
                        </th>
                        <th style={{ padding: '0.75rem', textAlign: 'right', color: '#718096', fontSize: '0.875rem', fontWeight: '600' }}>
                          Valor
                        </th>
                        <th style={{ padding: '0.75rem', textAlign: 'right', color: '#718096', fontSize: '0.875rem', fontWeight: '600' }}>
                          Variação
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {metricHistory.weekly.map((week, index) => {
                        const currentValue = getMetricValue(week, selectedMetric.type);
                        const previousValue = index < metricHistory.weekly.length - 1 
                          ? getMetricValue(metricHistory.weekly[index + 1], selectedMetric.type)
                          : currentValue;
                        const change = previousValue ? Math.round(((currentValue - previousValue) / previousValue) * 100) : 0;
                        
                        return (
                          <tr key={index} style={{ borderTop: '1px solid #e2e8f0', background: index === 0 ? '#f7fafc' : 'white' }}>
                            <td style={{ padding: '0.75rem', color: '#2d3748', fontWeight: index === 0 ? '600' : '400' }}>
                              {week.label}
                            </td>
                            <td style={{ padding: '0.75rem', color: '#718096', fontSize: '0.875rem' }}>
                              {week.date} ({week.dayOfWeek})
                            </td>
                            <td style={{ padding: '0.75rem', textAlign: 'right', color: '#2d3748', fontWeight: '600' }}>
                              {formatMetricValue(currentValue, selectedMetric.type)}
                            </td>
                            <td style={{ 
                              padding: '0.75rem', 
                              textAlign: 'right',
                              color: change >= 0 ? '#38a169' : '#e53e3e',
                              fontWeight: '600'
                            }}>
                              {index < metricHistory.weekly.length - 1 ? (
                                <>
                                  {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
                                </>
                              ) : '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Gráfico Mensal */}
              <div>
                <h3 style={{ 
                  margin: '0 0 1rem 0', 
                  color: '#2d3748',
                  fontSize: '1.125rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                Últimos 6 Meses
                </h3>
                
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={[...metricHistory.monthly].reverse()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis 
                      dataKey={(data) => `${data.month}/${data.year}`}
                      stroke="#a0aec0"
                      tick={{ fontSize: 11, fill: '#718096' }}
                      tickLine={false}
                      axisLine={{ stroke: '#e2e8f0' }}
                    />
                    <YAxis 
                      stroke="#a0aec0"
                      tick={{ fontSize: 11, fill: '#718096' }}
                      tickLine={false}
                      axisLine={{ stroke: '#e2e8f0' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        background: 'white', 
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        padding: '12px'
                      }}
                      formatter={(value) => [formatMetricValue(value, selectedMetric.type), selectedMetric.name]}
                      labelFormatter={(label, payload) => {
                        if (payload && payload[0]) {
                          return `${payload[0].payload.month}/${payload[0].payload.year}`;
                        }
                        return label;
                      }}
                    />
                    <Bar 
                      dataKey={(data) => getMetricValue(data, selectedMetric.type)}
                      fill="#0092ff"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>

                {/* Tabela Mensal */}
                <div style={{
                  marginTop: '1rem',
                  background: 'white',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  border: '1px solid #e2e8f0'
                }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#f7fafc' }}>
                        <th style={{ padding: '0.75rem', textAlign: 'left', color: '#718096', fontSize: '0.875rem', fontWeight: '600' }}>
                          Mês
                        </th>
                        <th style={{ padding: '0.75rem', textAlign: 'right', color: '#718096', fontSize: '0.875rem', fontWeight: '600' }}>
                          Valor
                        </th>
                        <th style={{ padding: '0.75rem', textAlign: 'right', color: '#718096', fontSize: '0.875rem', fontWeight: '600' }}>
                          Variação
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {metricHistory.monthly.map((month, index) => {
                        const currentValue = getMetricValue(month, selectedMetric.type);
                        const previousValue = index < metricHistory.monthly.length - 1 
                          ? getMetricValue(metricHistory.monthly[index + 1], selectedMetric.type)
                          : currentValue;
                        const change = previousValue ? Math.round(((currentValue - previousValue) / previousValue) * 100) : 0;
                        
                        return (
                          <tr key={index} style={{ borderTop: '1px solid #e2e8f0', background: index === 0 ? '#f7fafc' : 'white' }}>
                            <td style={{ padding: '0.75rem', color: '#2d3748', fontWeight: index === 0 ? '600' : '400' }}>
                              {month.month}/{month.year} {index === 0 && '(atual)'}
                            </td>
                            <td style={{ padding: '0.75rem', textAlign: 'right', color: '#2d3748', fontWeight: '600' }}>
                              {formatMetricValue(currentValue, selectedMetric.type)}
                            </td>
                            <td style={{ 
                              padding: '0.75rem', 
                              textAlign: 'right',
                              color: change >= 0 ? '#38a169' : '#e53e3e',
                              fontWeight: '600'
                            }}>
                              {index < metricHistory.monthly.length - 1 ? (
                                <>
                                  {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
                                </>
                              ) : '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#718096' }}>
              Erro ao carregar histórico
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translate(-50%, -40%);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%);
          }
        }
      `}</style>
    </>
  );
};
  // Render de loading inicial
  if (loading && !dashboardData) {
    return (
      <Container>
        <HeaderContainer>
          <HeaderLogo>Vyoo</HeaderLogo>
          <StatusIndicator>
            <LoadingSpinner />
            Carregando...
          </StatusIndicator>
        </HeaderContainer>
        <MainContent>
          <LoadingContainer>
            <LoadingSpinner />
            Carregando dados do dashboard...
          </LoadingContainer>
        </MainContent>
      </Container>
    );
  }

  return (
    <Container>
      <HeaderContainer>
  <HeaderLogo>Vyoo</HeaderLogo>
  
  
  <HeaderContent style={{ justifyContent: 'flex-start', gap: '2rem' }}>
  {/* Menu Operações com Click */}
  <div style={{ position: 'relative' }}>
    
    <div 
      onClick={() => setShowOperationsMenu(!showOperationsMenu)}
      style={{
        color: 'white',
        fontSize: '0.875rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        cursor: 'pointer',
        padding: '0.5rem 1rem',
        borderRadius: '6px',
        background: showOperationsMenu ? 'rgba(255,255,255,0.15)' : 'transparent',
        transition: 'background 0.2s'
      }}
    >
      <Filter size={16} />
      <span>Operações: <strong>{getMultiSelectText()}</strong></span>
      <ChevronDown 
        size={16} 
        style={{ 
          transform: showOperationsMenu ? 'rotate(180deg)' : 'rotate(0deg)',
          transition: 'transform 0.2s'
        }} 
      />
    </div>

    {/* Dropdown de Operações */}
    {showOperationsMenu && (
      <>
        {/* Overlay invisível para fechar ao clicar fora */}
        <div
          onClick={() => setShowOperationsMenu(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999
          }}
        />
        
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          marginTop: '0.5rem',
          background: 'white',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          minWidth: '300px',
          zIndex: 1000,
          animation: 'fadeIn 0.2s ease'
        }}>
          {/* Ações */}
          <div style={{
            display: 'flex',
            gap: '0.5rem',
            padding: '0.75rem',
            borderBottom: '1px solid #e2e8f0'
          }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSelectAll();
              }}
              style={{
                flex: 1,
                padding: '0.5rem',
                background: '#f7fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '4px',
                fontSize: '0.75rem',
                cursor: 'pointer',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#edf2f7'}
              onMouseLeave={(e) => e.target.style.background = '#f7fafc'}
            >
              Selecionar Todas
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDeselectAll();
              }}
              style={{
                flex: 1,
                padding: '0.5rem',
                background: '#f7fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '4px',
                fontSize: '0.75rem',
                cursor: 'pointer',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#edf2f7'}
              onMouseLeave={(e) => e.target.style.background = '#f7fafc'}
            >
              Limpar
            </button>
          </div>

          {/* Lista de operações */}
          <div style={{
            maxHeight: '400px',
            overflowY: 'auto',
            padding: '0.5rem'
          }}>
            {operations.map((op) => (
              <label 
                key={op.id}
                onClick={(e) => e.stopPropagation()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem',
                  cursor: 'pointer',
                  borderRadius: '4px',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#f7fafc'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <input
                  type="checkbox"
                  checked={selectedOperations.includes(op.id)}
                  onChange={() => handleOperationToggle(op.id)}
                  style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                />
                <span style={{ fontSize: '0.875rem', color: '#2d3748' }}>{op.name}</span>
              </label>
            ))}
          </div>
          
          {/* Botão de aplicar */}
          <div style={{
            padding: '0.75rem',
            borderTop: '1px solid #e2e8f0',
            background: '#f7fafc'
          }}>
            <button
              onClick={() => setShowOperationsMenu(false)}
              style={{
                width: '100%',
                padding: '0.5rem',
                background: '#667eea',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontSize: '0.875rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#5568d3'}
              onMouseLeave={(e) => e.target.style.background = '#667eea'}
            >
              Fechar
            </button>
          </div>
        </div>
      </>
    )}
  </div>

  {/* Menu Período com Click */}
  <div style={{ position: 'relative' }}>
    <div 
      onClick={() => setShowPeriodMenu(!showPeriodMenu)}
      style={{
        color: 'white',
        fontSize: '0.875rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        cursor: 'pointer',
        padding: '0.5rem 1rem',
        borderRadius: '6px',
        background: showPeriodMenu ? 'rgba(255,255,255,0.15)' : 'transparent',
        transition: 'background 0.2s'
      }}
    >
      <Calendar size={16} />
      <span>Período: <strong>{dateRange.start} até {dateRange.end}</strong></span>
      <ChevronDown 
        size={16} 
        style={{ 
          transform: showPeriodMenu ? 'rotate(180deg)' : 'rotate(0deg)',
          transition: 'transform 0.2s'
        }} 
      />
    </div>

    {/* Dropdown de Período */}
    {showPeriodMenu && (
      <>
        {/* Overlay invisível para fechar ao clicar fora */}
        <div
          onClick={() => setShowPeriodMenu(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999
          }}
        />
        
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          marginTop: '0.5rem',
          background: 'white',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          padding: '1rem',
          minWidth: '350px',
          zIndex: 1000,
          animation: 'fadeIn 0.2s ease'
        }}
        onClick={(e) => e.stopPropagation()}
        >
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ 
              display: 'block', 
              fontSize: '0.75rem', 
              color: '#718096', 
              marginBottom: '0.5rem' 
            }}>
              Data Inicial
            </label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                fontSize: '0.875rem'
              }}
            />
          </div>

          <div>
            <label style={{ 
              display: 'block', 
              fontSize: '0.75rem', 
              color: '#718096', 
              marginBottom: '0.5rem' 
            }}>
              Data Final
            </label>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                fontSize: '0.875rem'
              }}
            />
          </div>

          {/* Atalhos rápidos */}
          <div style={{ 
            marginTop: '1rem', 
            paddingTop: '1rem', 
            borderTop: '1px solid #e2e8f0' 
          }}>
            <div style={{ fontSize: '0.75rem', color: '#718096', marginBottom: '0.5rem' }}>
              Atalhos:
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {[
                { label: 'Hoje', days: 0 },
                { label: '7 dias', days: 7 },
                { label: '15 dias', days: 15 },
                { label: '30 dias', days: 30 }
              ].map(shortcut => (
                <button
                  key={shortcut.label}
                  onClick={() => {
                    const today = new Date();
                    const start = new Date(today.getTime() - (shortcut.days - (shortcut.days === 0 ? 0 : 1)) * 24 * 60 * 60 * 1000);
                    setDateRange({
                      start: start.toISOString().split('T')[0],
                      end: today.toISOString().split('T')[0]
                    });
                  }}
                  style={{
                    padding: '0.375rem 0.875rem',
                    background: '#667eea',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    fontWeight: '500',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#5568d3'}
                  onMouseLeave={(e) => e.target.style.background = '#667eea'}
                >
                  {shortcut.label}
                </button>
              ))}
            </div>
          </div>
          
          {/* Botão de fechar */}
          <button
            onClick={() => setShowPeriodMenu(false)}
            style={{
              width: '100%',
              marginTop: '1rem',
              padding: '0.5rem',
              background: '#667eea',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '0.875rem',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#5568d3'}
            onMouseLeave={(e) => e.target.style.background = '#667eea'}
          >
            Fechar
          </button>
        </div>
      </>
    )}
  </div>

  {/* Status de Loading */}
  {loading && (
    <StatusIndicator style={{ marginLeft: 'auto' }}>
      <LoadingSpinner />
      Atualizando...
    </StatusIndicator>
  )}

  {/* Botão de Filtrar */}
  <button
    onClick={handleApplyFilters}
    style={{
      background: '#ffffff',
      color: '#667eea',
      border: 'none',
      borderRadius: '6px',
      padding: '0.5rem 1.5rem',
      fontSize: '0.875rem',
      fontWeight: 'bold',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
      transition: 'all 0.2s'
    }}
    onMouseEnter={(e) => e.target.style.background = '#f8f9fa'}
    onMouseLeave={(e) => e.target.style.background = '#ffffff'}
  >
    <Filter size={16} />
    Filtrar
  </button>
</HeaderContent>
</HeaderContainer>

{/* Adicione este CSS */}
<style>{`
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(-5px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`}</style>

      <MainContent>
        {/* Header com nome da operação atual */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.75rem 1rem',
          background: 'white',
          borderRadius: '12px',
          marginBottom: '1rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          fontSize: '0.875rem',
          color: '#718096',
          maxWidth: '100%',
          marginLeft: 'auto',
          marginRight: 'auto'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: autoRefreshEnabled ? '#48bb78' : '#a0aec0',
              animation: 'pulse 2s infinite'
            }}></div>
            <span>
              {autoRefreshEnabled ? 'Rodízio automático ativo' : 'Atualização automática pausada'}
            </span>
            {autoRefreshEnabled && operations.length > 0 && selectedOperations.length === 1 && (
              <span style={{ 
                color: '#667eea', 
                fontWeight: '600',
                marginLeft: '0.5rem'
              }}>
                {(() => {
                  const effectiveOpId = (lastCompletedOperationId && lastCompletedOperationId !== 'all') ? lastCompletedOperationId : selectedOperations[0];
                  const effectiveStr = String(effectiveOpId);
                  const match = operations.find(op => String(op.id) === effectiveStr);
                  let idx = operations.findIndex(op => String(op.id) === effectiveStr);
                  if (idx < 0) idx = currentOperationIndex;
                  const name = match ? match.name : 'Todas as operações';
                  return `• ${name} (${Math.max(1, idx + 1)}/${operations.length})`;
                })()}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              onClick={() => setAutoRefreshEnabled(v => !v)}
              style={{
                background: autoRefreshEnabled ? '#48bb78' : '#a0aec0',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                padding: '0.25rem 0.6rem',
                fontSize: '0.75rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              {autoRefreshEnabled ? 'Auto: ON' : 'Auto: OFF'}
            </button>
            <span style={{ fontSize: '0.75rem', color: '#a0aec0' }}>
              {lastUpdate.toLocaleTimeString('pt-BR')}
            </span>
          </div>
        </div>

        <style jsx>{`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}</style>
        <div style={{padding: '2rem'}}>
          <PageTitle>
            
            {selectedOperations.length > 0 && !selectedOperations.includes('all') && (
              <span style={{fontSize: '1rem', fontWeight: 'normal', color: '#027fe9', display: 'block'}}>
                {selectedOperations.length === 1 
                  ? (operations.find(op => String(op.id) === String((lastCompletedOperationId && lastCompletedOperationId !== 'all') ? lastCompletedOperationId : selectedOperations[0]))?.name || 'Todas as operações')
                  : `${selectedOperations.length} operações selecionadas`
                }
              </span>
            )}
          </PageTitle>

          {error && (
            <ErrorContainer>
              <AlertTriangle size={20} />
              Erro ao carregar dados: {error}
            </ErrorContainer>
          )}

          {loadingStates.dashboard ? (
            <SkeletonLoader />
          ) : dashboardData && (
            <>
            <MetricsGrid>
              {/* Card 1: Vendas Realizadas com Comparativo Completo */}
              <MetricCard 
                onClick={() => handleMetricClick(
                  'sales',
                  'Vendas Realizadas',
                  metrics.totalSales?.toLocaleString() || '0',
                  <TrendingUp size={24} color="white" />
                )}
                style={{ cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '';
                }}
              >
                <MetricHeader>
                  <div style={{width: '100%'}}>
                    <MetricValue>{metrics.totalSales?.toLocaleString() || '0'}</MetricValue>
                    <MetricLabel>Vendas Realizadas</MetricLabel>
                    
                   {/* Comparativo com mês anterior */}
                    {(() => {
                      const comparisonData = getSelectedOperationData();
                      return comparisonData && (
                        <div style={{
                          marginTop: '1rem',
                          padding: '1rem',
                          background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
                          borderRadius: '8px'
                        }}>
                          <div style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center', 
                            marginBottom: '0.75rem' 
                          }}>
                            <div>
                              <div style={{ fontSize: '0.7rem', color: '#667eea', fontWeight: '600' }}>
                                vs Mês Anterior
                              </div>
                              <div style={{ fontSize: '1.1rem', fontWeight: '700', color: '#667eea' }}>
                                {comparisonData.lastMonth.orders} vendas
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{
                                fontSize: '1rem',
                                fontWeight: '700',
                                color: (comparisonData.current.orders - comparisonData.lastMonth.orders) >= 0 ? '#38a169' : '#e53e3e'
                              }}>
                                {(comparisonData.current.orders - comparisonData.lastMonth.orders) >= 0 ? '+' : ''}
                                {comparisonData.current.orders - comparisonData.lastMonth.orders}
                              </div>
                              <div style={{ fontSize: '0.7rem', color: '#718096' }}>
                                {((comparisonData.current.orders - comparisonData.lastMonth.orders) / (comparisonData.lastMonth.orders || 1) * 100).toFixed(1)}%
                              </div>
                            </div>
                          </div>
                          
                          {/* Barra de progresso */}
                          <div style={{
                            background: 'rgba(102, 126, 234, 0.2)',
                            borderRadius: '10px',
                            height: '8px',
                            overflow: 'hidden',
                            marginBottom: '0.75rem'
                          }}>
                            <div style={{
                              background: '#667eea',
                              height: '100%',
                              width: `${comparisonData.lastMonth.orders > 0 ? Math.min((comparisonData.current.orders / comparisonData.lastMonth.orders) * 100, 100) : 0}%`,
                              borderRadius: '10px',
                              transition: 'width 1s ease'
                            }}></div>
                          </div>
                          
                          {/* Faltam/Superou */}
                          {comparisonData.current.orders < comparisonData.lastMonth.orders ? (
                            <div style={{ 
                              fontSize: '0.75rem', 
                              color: '#667eea', 
                              textAlign: 'center',
                              fontWeight: '600'
                            }}>
                              📈 Faltam {comparisonData.lastMonth.orders - comparisonData.current.orders} vendas para atingir o mês anterior
                            </div>
                          ) : (
                            <div style={{ 
                              fontSize: '0.75rem', 
                              color: '#38a169', 
                              textAlign: 'center',
                              fontWeight: '600'
                            }}>
                              🎉 Meta superada em {comparisonData.current.orders - comparisonData.lastMonth.orders} vendas!
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    <div style={{
                      marginTop: '1rem',
                      paddingTop: '1rem',
                      borderTop: '1px solid #e2e8f0',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '0.5rem',
                      fontSize: '0.875rem'
                    }}>
                      <div>
                        <div style={{color: '#718096', fontSize: '0.75rem'}}>Taxa de Conversão</div>
                        <div style={{fontWeight: '600', color: '#667eea', fontSize: '1.1rem'}}>
                          {metrics.conversionRate || 0}%
                        </div>
                      </div>
                      <div>
                        <div style={{color: '#718096', fontSize: '0.75rem'}}>Ticket Médio</div>
                        <div style={{fontWeight: '600', color: '#2d3748', fontSize: '1.1rem'}}>
                          R$ {(metrics.avgTicket || 0).toFixed(2)}
                        </div>
                      </div>
                    </div>

                    <div style={{ 
                      marginTop: '0.75rem', 
                      fontSize: '0.75rem', 
                      color: '#667eea',
                      fontWeight: '500'
                    }}>
                      Clique para ver histórico detalhado
                    </div>
                  </div>
                  <MetricIcon bgColor="#667eea">
                    <TrendingUp size={24} color="white" />
                  </MetricIcon>
                </MetricHeader>
              </MetricCard>

              {/* Card 2: Receita Total com Comparativo Completo */}
              <MetricCard 
                onClick={() => handleMetricClick(
                  'revenue',
                  'Receita Total',
                  `R$ ${metrics?.totalRevenue?.toLocaleString('pt-BR', {minimumFractionDigits: 2}) || '0,00'}`,
                  <Award size={24} color="white" />
                )}
                style={{ cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '';
                }}
              >
                <MetricHeader>
                  <div style={{width: '100%'}}>
                    <MetricValue>R$ {metrics?.totalRevenue?.toLocaleString('pt-BR', {minimumFractionDigits: 2}) || '0,00'}</MetricValue>
                    <MetricLabel>Receita Total</MetricLabel>
                    
                    {/* Comparativo com mês anterior */}
                    {(() => {
                      const comparisonData = getSelectedOperationData();
                      return comparisonData && (
                        <div style={{
                          marginTop: '1rem',
                          padding: '1rem',
                          background: comparisonData.comparison.hasLastMonthData
                            ? (comparisonData.comparison.isPositive 
                                ? 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)'
                                : 'linear-gradient(135deg, #fff5f5 0%, #fed7d7 100%)')
                            : 'linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%)',
                          borderRadius: '8px'
                        }}>
                          {comparisonData.comparison.hasLastMonthData ? (
                            <>
                              {/* Grid com Atual e Meta */}
                              <div style={{ 
                                display: 'flex', 
                                justifyContent: 'space-between', 
                                alignItems: 'center', 
                                marginBottom: '0.75rem' 
                              }}>
                                <div>
                                  <div style={{ fontSize: '0.7rem', color: '#38a169', fontWeight: '600' }}>
                                    Atual
                                  </div>
                                  <div style={{ fontSize: '1.1rem', fontWeight: '700', color: '#38a169' }}>
                                    R$ {(comparisonData.current.revenue / 1000).toFixed(1)}k
                                  </div>
                                </div>
                                <div style={{ textAlign: 'center' }}>
                                  <div style={{
                                    fontSize: '1.2rem',
                                    fontWeight: '700',
                                    color: comparisonData?.comparison?.isPositive ? '#38a169' : '#e53e3e'
                                  }}>
                                    {Number(comparisonData?.comparison?.progressPercent ?? 0).toFixed(0)}%
                                  </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontSize: '0.7rem', color: '#718096', fontWeight: '600' }}>
                                    Meta
                                  </div>
                                  <div style={{ fontSize: '1.1rem', fontWeight: '700', color: '#718096' }}>
                                    R$ {(comparisonData.lastMonth.revenue / 1000).toFixed(1)}k
                                  </div>
                                </div>
                              </div>
                              
                              {/* Barra de progresso */}
                              <div style={{
                                background: 'rgba(56, 161, 105, 0.2)',
                                borderRadius: '10px',
                                height: '8px',
                                overflow: 'hidden',
                                marginBottom: '0.75rem'
                              }}>
                                <div style={{
                                  background: comparisonData.comparison.isPositive 
                                    ? 'linear-gradient(90deg, #48bb78 0%, #38a169 100%)'
                                    : 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                                  height: '100%',
                                  width: `${comparisonData.comparison.progressPercent}%`,
                                  borderRadius: '10px',
                                  transition: 'width 1s ease'
                                }}></div>
                              </div>
                              
                              {/* Faltam ou Superou */}
                              {!comparisonData.comparison.isPositive ? (
                                <>
                                  <div style={{
                                    background: 'rgba(229, 62, 62, 0.15)',
                                    padding: '0.5rem',
                                    borderRadius: '6px',
                                    marginBottom: '0.5rem',
                                    textAlign: 'center'
                                  }}>
                                    <div style={{ fontSize: '0.7rem', color: '#e53e3e', fontWeight: '600' }}>
                                      Faltam para atingir o mês anterior
                                    </div>
                                    <div style={{ fontSize: '1rem', fontWeight: '700', color: '#e53e3e' }}>
                                      R$ {Math.abs(comparisonData.comparison.difference).toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                                    </div>
                                  </div>
                                  
                                  <div style={{
                                    background: 'rgba(56, 161, 105, 0.15)',
                                    padding: '0.5rem',
                                    borderRadius: '6px',
                                    textAlign: 'center'
                                  }}>
                                    <div style={{ fontSize: '0.7rem', color: '#38a169', fontWeight: '600' }}>
                                      🎯 Meta Diária Necessária
                                    </div>
                                    <div style={{ fontSize: '1rem', fontWeight: '700', color: '#38a169' }}>
                                      R$ {comparisonData.timeline.dailyTarget.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                                    </div>
                                    <div style={{ fontSize: '0.65rem', color: '#718096', marginTop: '0.25rem' }}>
                                      nos próximos {comparisonData.timeline.daysRemaining} dias
                                    </div>
                                  </div>
                                </>
                              ) : (
                                <div style={{ 
                                  fontSize: '0.75rem', 
                                  color: '#38a169', 
                                  textAlign: 'center',
                                  fontWeight: '600',
                                  background: 'rgba(56, 161, 105, 0.15)',
                                  padding: '0.75rem',
                                  borderRadius: '6px'
                                }}>
                                  🎉 Meta superada em R$ {Math.abs(comparisonData.comparison.difference).toLocaleString('pt-BR', {minimumFractionDigits: 2})}!
                                </div>
                              )}
                            </>
                          ) : (
                            <div style={{ textAlign: 'center', padding: '0.5rem' }}>
                              <div style={{ fontSize: '0.7rem', color: '#718096', marginBottom: '0.5rem' }}>
                                Receita Atual
                              </div>
                              <div style={{ fontSize: '1.3rem', fontWeight: '700', color: '#2d3748', marginBottom: '0.75rem' }}>
                                R$ {comparisonData.current.revenue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                              </div>
                              <div style={{
                                background: 'rgba(113, 128, 150, 0.1)',
                                padding: '0.75rem',
                                borderRadius: '6px'
                              }}>
                                <div style={{ fontSize: '0.7rem', color: '#718096', fontWeight: '600' }}>
                                  📊 Sem dados do mês anterior
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    
                    <div style={{
                      marginTop: '1rem',
                      paddingTop: '1rem',
                      borderTop: '1px solid #e2e8f0',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '0.5rem',
                      fontSize: '0.875rem'
                    }}>
                      <div>
                        <div style={{color: '#718096', fontSize: '0.75rem'}}>Per Capita</div>
                        <div style={{fontWeight: '600', color: '#38a169', fontSize: '1.1rem'}}>
                          R$ {((metrics?.totalRevenue || 0) / (metrics?.totalPax || 1)).toFixed(2)}
                        </div>
                      </div>
                      <div>
                        <div style={{color: '#718096', fontSize: '0.75rem'}}>Vendedores</div>
                        <div style={{fontWeight: '600', color: '#2d3748', fontSize: '1.1rem'}}>
                          {sellersRanking.length}
                        </div>
                      </div>
                    </div>
                    
                    <div style={{ 
                      marginTop: '0.75rem', 
                      fontSize: '0.75rem', 
                      color: '#38a169',
                      fontWeight: '500'
                    }}>
                      Clique para ver histórico detalhado
                    </div>
                  </div>
                  <MetricIcon bgColor="#38a169">
                    <Award size={24} color="white" />
                  </MetricIcon>
                </MetricHeader>
              </MetricCard>

              {/* Card 3: PAX com Timeline de Dias */}
              <MetricCard 
                onClick={() => handleMetricClick(
                  'pax',
                  'Total PAX (Visitantes)',
                  metrics.totalPax?.toLocaleString() || '0',
                  <Users size={24} color="white" />
                )}
                style={{ cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '';
                }}
              >
                <MetricHeader>
                  <div style={{width: '100%'}}>
                    <MetricValue>{metrics.totalPax?.toLocaleString() || '0'}</MetricValue>
                    <MetricLabel>Total PAX (Visitantes)</MetricLabel>

                    {/* Melhor e Pior Dia */}
                    {paxStats && paxStats.bestDay && (
                      <div style={{
                        marginTop: '1rem',
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '0.75rem'
                      }}>
                        {/* Melhor Dia */}
                        <div style={{
                          background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                          padding: '0.75rem',
                          borderRadius: '8px',
                          
                        }}>
                          <div style={{ fontSize: '0.65rem', color: '#38a169', fontWeight: '600', marginBottom: '0.25rem' }}>
                            Melhor Dia
                          </div>
                          <div style={{ fontSize: '1.2rem', fontWeight: '700', color: '#38a169' }}>
                            {paxStats.bestDay.visitors.toLocaleString()}
                          </div>
                          <div style={{ fontSize: '0.65rem', color: '#718096', marginTop: '0.25rem' }}>
                            {new Date(paxStats.bestDay.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                            {' • '}
                            {paxStats.bestDay.dayName}
                          </div>
                        </div>

                        {/* Pior Dia */}
                        <div style={{
                          background: 'linear-gradient(135deg, #fff5f5 0%, #fed7d7 100%)',
                          padding: '0.75rem',
                          borderRadius: '8px',
                         
                        }}>
                          <div style={{ fontSize: '0.65rem', color: '#e53e3e', fontWeight: '600', marginBottom: '0.25rem' }}>
                            Menor Dia
                          </div>
                          <div style={{ fontSize: '1.2rem', fontWeight: '700', color: '#e53e3e' }}>
                            {paxStats.worstDay.visitors.toLocaleString()}
                          </div>
                          <div style={{ fontSize: '0.65rem', color: '#718096', marginTop: '0.25rem' }}>
                            {new Date(paxStats.worstDay.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                            {' • '}
                            {paxStats.worstDay.dayName}
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Timeline de dias com detalhes */}
                    {monthlyComparison && (
                      <div style={{
                        marginTop: '1rem',
                        padding: '1rem',
                        background: 'linear-gradient(135deg, #fff5f0 0%, #fed7d7 100%)',
                        borderRadius: '8px'
                      }}>
                        <div style={{ 
                          display: 'flex', 
                          justifyContent: 'space-around',
                          marginBottom: '0.75rem'
                        }}>
                          <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '0.7rem', color: '#ed8936', fontWeight: '600' }}>
                              Decorridos
                            </div>
                            <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#ed8936' }}>
                              {monthlyComparison.timeline.daysElapsed}
                            </div>
                            <div style={{ fontSize: '0.65rem', color: '#718096' }}>dias</div>
                          </div>
                          
                          <div style={{ 
                            width: '1px', 
                            background: 'rgba(237, 137, 54, 0.3)',
                            margin: '0 0.5rem'
                          }}></div>
                          
                          <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '0.7rem', color: '#ed8936', fontWeight: '600' }}>
                              Restantes
                            </div>
                            <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#ed8936' }}>
                              {monthlyComparison.timeline.daysRemaining}
                            </div>
                            <div style={{ fontSize: '0.65rem', color: '#718096' }}>dias</div>
                          </div>
                        </div>
                        
                        {/* Barra de progresso de dias */}
                        <div style={{
                          background: 'rgba(237, 137, 54, 0.2)',
                          borderRadius: '10px',
                          height: '8px',
                          overflow: 'hidden',
                          marginBottom: '0.5rem'
                        }}>
                          <div style={{
                            background: '#ed8936',
                            height: '100%',
                            width: `${(monthlyComparison.timeline.daysElapsed / (monthlyComparison.timeline.daysElapsed + monthlyComparison.timeline.daysRemaining)) * 100}%`,
                            borderRadius: '10px',
                            transition: 'width 1s ease'
                          }}></div>
                        </div>
                        
                        <div style={{ 
                          fontSize: '0.7rem', 
                          color: '#ed8936', 
                          textAlign: 'center',
                          fontWeight: '600'
                        }}>
                          {((monthlyComparison.timeline.daysElapsed / (monthlyComparison.timeline.daysElapsed + monthlyComparison.timeline.daysRemaining)) * 100).toFixed(0)}% do mês transcorrido
                        </div>
                      </div>
                    )}
                    
                    <div style={{
                      marginTop: '1rem',
                      paddingTop: '1rem',
                      borderTop: '1px solid #e2e8f0',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '0.5rem',
                      fontSize: '0.875rem'
                    }}>
                      <div>
                        <div style={{color: '#718096', fontSize: '0.75rem'}}>Penetração</div>
                        <div style={{fontWeight: '600', color: '#ed8936', fontSize: '1.1rem'}}>
                          {((metrics?.totalSales || 0) / (metrics?.totalPax || 1) * 100).toFixed(1)}%
                        </div>
                      </div>
                      <div>
                        <div style={{color: '#718096', fontSize: '0.75rem'}}>Fotos/Venda</div>
                        <div style={{fontWeight: '600', color: '#2d3748', fontSize: '1.1rem'}}>
                          {((metrics?.totalPhotos || 0) / (metrics?.totalSales || 1)).toFixed(1) || '0'}
                        </div>
                      </div>
                    </div>
                    
                    <div style={{ 
                      marginTop: '0.75rem', 
                      fontSize: '0.75rem', 
                      color: '#ed8936',
                      fontWeight: '500'
                    }}>
                      Clique para ver histórico detalhado
                    </div>
                  </div>
                  <MetricIcon bgColor="#ed8936">
                    <Users size={24} color="white" />
                  </MetricIcon>
                </MetricHeader>
              </MetricCard>          
              {/* Card 4: Melhor Dia */}
                <MetricCard>
                  <MetricHeader>
                    <div style={{width: '100%'}}>
                      <MetricValue style={{fontSize: '1.5rem'}}>
                        {bestDay ? new Date(bestDay.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) : '-'}
                      </MetricValue>
                      <MetricLabel>Melhor Dia do Mês</MetricLabel>
                      
                      {bestDay ? (
                        <>
                          <div style={{
                            marginTop: '1rem',
                            display: 'grid',
                            gridTemplateColumns: '1fr',
                            gap: '0.75rem'
                          }}>
                            {/* Melhor Dia de Faturamento */}
                            {revenueStats && revenueStats.bestDay && (
                              <div style={{
                                background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                                padding: '0.75rem',
                                borderRadius: '8px',
                                
                              }}>
                                <div style={{ fontSize: '0.65rem', color: '#38a169', fontWeight: '600', marginBottom: '0.25rem' }}>
                                  Melhor Faturamento
                                </div>
                                <div style={{ fontSize: '1.2rem', fontWeight: '700', color: '#38a169' }}>
                                  R$ {(revenueStats.bestDay.revenue / 1000).toFixed(1)}k
                                </div>
                                <div style={{ fontSize: '0.65rem', color: '#718096', marginTop: '0.25rem' }}>
                                  {revenueStats.bestDay.formatted} • {revenueStats.bestDay.dayName}
                                </div>
                                <div style={{ fontSize: '0.65rem', color: '#718096' }}>
                                  {revenueStats.bestDay.sales} vendas
                                </div>
                              </div>
                            )}

                            {/* Pior Dia de Faturamento */}
                            {revenueStats && revenueStats.worstDay && (
                              <div style={{
                                background: 'linear-gradient(135deg, #fff5f5 0%, #fed7d7 100%)',
                                padding: '0.75rem',
                                borderRadius: '8px',
                                
                              }}>
                                <div style={{ fontSize: '0.65rem', color: '#e53e3e', fontWeight: '600', marginBottom: '0.25rem' }}>
                                  Menor Faturamento
                                </div>
                                <div style={{ fontSize: '1.2rem', fontWeight: '700', color: '#e53e3e' }}>
                                  R$ {(revenueStats.worstDay.revenue / 1000).toFixed(1)}k
                                </div>
                                <div style={{ fontSize: '0.65rem', color: '#718096', marginTop: '0.25rem' }}>
                                  {revenueStats.worstDay.formatted} • {revenueStats.worstDay.dayName}
                                </div>
                                <div style={{ fontSize: '0.65rem', color: '#718096' }}>
                                  {revenueStats.worstDay.sales} vendas
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Informações adicionais do bestDay */}
                          <div style={{
                            marginTop: '1rem',
                            paddingTop: '1rem',
                            borderTop: '1px solid #e2e8f0',
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '0.5rem'
                          }}>
                            <div>
                              <div style={{color: '#718096', fontSize: '0.75rem'}}>Receita</div>
                              <div style={{fontWeight: '600', color: '#38a169', fontSize: '1.1rem'}}>
                                R$ {(bestDay.totalRevenue / 1000).toFixed(1)}k
                              </div>
                            </div>
                            <div>
                              <div style={{color: '#718096', fontSize: '0.75rem'}}>Vendas</div>
                              <div style={{fontWeight: '600', color: '#667eea', fontSize: '1.1rem'}}>
                                {bestDay.totalSales}
                              </div>
                            </div>
                          </div>
                        </>
                      ) : (
                        <div style={{ padding: '2rem 0', color: '#a0aec0', fontSize: '0.875rem' }}>
                          Sem dados no mês atual
                        </div>
                      )}
                    </div>
                    <MetricIcon bgColor="#ffd700">
                      <Calendar size={24} color="white" />
                    </MetricIcon>
                  </MetricHeader>
                </MetricCard>
            </MetricsGrid>
            {/* Seção de Comparativo de Operações */}
            {operationsComparison.length > 0 && (
              <div style={{
                background: 'white',
                borderRadius: '16px',
                padding: '2rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                marginBottom: '2rem'
              }}>
                <div style={{
                  fontSize: '1.25rem',
                  fontWeight: '700',
                  color: '#2d3748',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  Performance por Operação
                  <span style={{
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    color: '#667eea',
                    background: '#eef2ff',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '12px'
                  }}>
                    {operationsComparison.length} operações
                  </span>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: '1.5rem'
                }}>
                  {operationsComparison.map((operation, index) => (
            <div
              key={operation.operation_id}
              style={{
                background: 'linear-gradient(135deg, #ffffff 0%, #f7fafc 100%)',
                borderRadius: '12px',
                padding: '1.5rem',
                border: '2px solid #e2e8f0',
                transition: 'all 0.3s',
                position: 'relative',
                overflow: 'hidden'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(102, 126, 234, 0.15)';
                e.currentTarget.style.borderColor = '#667eea';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.borderColor = '#e2e8f0';
              }}
            >
              {/* Badge de posição */}
              <div style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: index === 0 ? 'linear-gradient(135deg, #ffd700 0%, #ffed4e 100%)' :
                            index === 1 ? 'linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%)' :
                            index === 2 ? 'linear-gradient(135deg, #cd7f32 0%, #e8a87c 100%)' :
                            '#e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                fontSize: '0.875rem',
                color: index < 3 ? '#2d3748' : '#718096',
                boxShadow: index < 3 ? '0 2px 4px rgba(0,0,0,0.1)' : 'none'
              }}>
                {index === 0 ? '1' : index === 1 ? '2' : index === 2 ? '3' : index + 1}
              </div>

              {/* Nome da operação */}
              <div style={{
                fontSize: '1.1rem',
                fontWeight: '700',
                color: '#2d3748',
                marginBottom: '1rem',
                paddingRight: '2.5rem'
              }}>
                {operation.operation_name}
              </div>

              {/* Receita Atual */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem'
              }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#718096', marginBottom: '0.25rem' }}>
                    Receita Atual
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#38a169' }}>
                    R$ {(operation.current.revenue / 1000).toFixed(1)}k
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#a0aec0' }}>
                    {operation.current.orders} vendas
                  </div>
                </div>

                {/* Status visual */}
                {operation.comparison.hasLastMonthData && (
                  <div style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    background: operation.comparison.isPositive 
                      ? 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)'
                      : 'linear-gradient(135deg, #fc8181 0%, #f56565 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                  }}>
                    <div style={{ fontSize: '1.2rem' }}>
                      {operation.comparison.isPositive ? '📈' : '📉'}
                    </div>
                    <div style={{ fontSize: '0.7rem', fontWeight: '700' }}>
                      {Number(operation?.comparison?.percentChange ?? 0).toFixed(0)}%
                    </div>
                  </div>
                )}
              </div>

              {/* Comparativo com mês anterior */}
              {operation.comparison.hasLastMonthData ? (
                <>
                  {/* Barra de progresso principal */}
                  <div style={{
                  background: '#e2e8f0',
                  borderRadius: '10px',
                  height: '12px',
                  overflow: 'hidden',
                  marginBottom: '0.75rem',
                  position: 'relative'
                }}>
                  <div style={{
                    background: (() => {
                      const percent = operation.comparison.progressPercent;
                      
                      // Interpolação de cor suave
                      let r, g, b;
                      
                      if (percent < 50) {
                        // 0-50%: Vermelho (229,62,62) → Amarelo (245,158,11)
                        const t = percent / 50;
                        r = Math.round(229 + (245 - 229) * t);
                        g = Math.round(62 + (158 - 62) * t);
                        b = Math.round(62 + (11 - 62) * t);
                      } else {
                        // 50-100%: Amarelo (245,158,11) → Verde (56,161,105)
                        const t = (percent - 50) / 50;
                        r = Math.round(245 + (56 - 245) * t);
                        g = Math.round(158 + (161 - 158) * t);
                        b = Math.round(11 + (105 - 11) * t);
                      }
                      
                      return `linear-gradient(90deg, rgb(${r}, ${g}, ${b}) 0%, rgb(${Math.min(r + 20, 255)}, ${Math.min(g + 20, 255)}, ${Math.min(b + 20, 255)}) 100%)`;
                    })(),
                    height: '100%',
                    width: `${operation.comparison.progressPercent}%`,
                    borderRadius: '10px',
                    transition: 'width 1s ease, background 0.5s ease',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}></div>
                  
                  {/* Percentual na barra */}
                  <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    fontSize: '0.7rem',
                    fontWeight: '700',
                    color: operation.comparison.progressPercent > 40 ? 'white' : '#2d3748',
                    textShadow: operation.comparison.progressPercent > 40 ? '0 1px 2px rgba(0,0,0,0.3)' : 'none'
                  }}>
                    {Number(operation?.comparison?.progressPercent ?? 0).toFixed(0)}%
                  </div>
                </div>

                  {/* Grid com Meta e Status */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '0.5rem',
                    marginBottom: '0.75rem'
                  }}>
                    {/* Mês Anterior */}
                    <div style={{
                      background: 'rgba(113, 128, 150, 0.1)',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      textAlign: 'center'
                    }}>
                      <div style={{ fontSize: '0.65rem', color: '#718096', marginBottom: '0.25rem' }}>
                        Meta (Mês Anterior)
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: '700', color: '#2d3748' }}>
                        R$ {(operation.lastMonth.revenue / 1000).toFixed(1)}k
                      </div>
                      <div style={{ fontSize: '0.65rem', color: '#a0aec0', marginTop: '0.25rem' }}>
                        {operation.lastMonth.orders} vendas
                      </div>
                    </div>

                    {/* Status (Falta/Superou) */}
                    <div style={{
                      background: operation.comparison.isPositive 
                        ? 'rgba(72, 187, 120, 0.15)'
                        : 'rgba(229, 62, 62, 0.15)',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      textAlign: 'center',
                      border: `2px solid ${operation.comparison.isPositive ? '#48bb78' : '#e53e3e'}`
                    }}>
                      <div style={{ 
                        fontSize: '0.65rem', 
                        color: operation.comparison.isPositive ? '#38a169' : '#e53e3e',
                        fontWeight: '600',
                        marginBottom: '0.25rem'
                      }}>
                        {operation.comparison.isPositive ? 'Superou' : 'Faltam'}
                      </div>
                      <div style={{ 
                        fontSize: '0.9rem', 
                        fontWeight: '700', 
                        color: operation.comparison.isPositive ? '#38a169' : '#e53e3e'
                      }}>
                        R$ {(Math.abs(operation.comparison.difference) / 1000).toFixed(1)}k
                      </div>
                      <div style={{ 
                        fontSize: '0.65rem', 
                        color: operation.comparison.isPositive ? '#38a169' : '#e53e3e',
                        marginTop: '0.25rem'
                      }}>
                        {operation.comparison.percentChange > 0 ? '+' : ''}{operation.comparison.percentChange.toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  {/* Meta Diária - só mostra se ainda falta */}
                  {!operation.comparison.isPositive && operation.timeline && operation.timeline.daysRemaining > 0 && (
                    <div style={{
                      background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      border: '2px solid #667eea'
                    }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '0.5rem'
                      }}>
                        <div style={{ fontSize: '0.7rem', color: '#667eea', fontWeight: '600' }}>
                          Meta Diária
                        </div>
                        <div style={{ fontSize: '0.9rem', fontWeight: '700', color: '#667eea' }}>
                          R$ {(operation.timeline.dailyTarget / 1000).toFixed(1)}k
                        </div>
                      </div>
                      
                      {/* Barra de progresso dos dias */}
                      <div style={{
                        background: 'rgba(102, 126, 234, 0.2)',
                        borderRadius: '8px',
                        height: '6px',
                        overflow: 'hidden',
                        marginBottom: '0.5rem'
                      }}>
                        <div style={{
                          background: '#667eea',
                          height: '100%',
                          width: `${((30 - operation.timeline.daysRemaining) / 30) * 100}%`,
                          borderRadius: '8px',
                          transition: 'width 1s ease'
                        }}></div>
                      </div>
                      
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.65rem',
                        color: '#667eea'
                      }}>
                        <span>Dias decorridos</span>
                        <span style={{ fontWeight: '600' }}>
                          Restam {operation.timeline.daysRemaining} dias
                        </span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div style={{
                  background: 'rgba(113, 128, 150, 0.1)',
                  padding: '1rem',
                  borderRadius: '8px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '0.75rem', color: '#718096', fontWeight: '600' }}>
                    📊 Sem dados do mês anterior
                  </div>
                </div>
              )}
            </div>
          ))}
                </div>
              </div>
            )}

        {/* Adicione o Modal */}
             <MetricHistoryModal />

                  <ChartsGrid>
                      {/* Card Unificado: Distribuição e Performance de Fotógrafos/Editores */}
                    {photosSummary && photosSummary.photoTypes && photosSummary.photoTypes.length > 0 && (
                      <ChartCard style={{ gridColumn: 'span 2' }}>
                        {/* Resumo Geral no Topo */}
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, 1fr)',
                          gap: '1rem',
                          marginBottom: '2rem'
                        }}>
                          <div style={{ 
                            textAlign: 'center', 
                            padding: '1.5rem', 
                            background: 'linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%)', 
                            borderRadius: '12px',
                            border: '2px solid #e2e8f0'
                          }}>
                            <div style={{ fontSize: '0.875rem', color: '#718096', marginBottom: '0.5rem', fontWeight: '600' }}>
                              📸 Total de Fotos
                            </div>
                            <div style={{ fontSize: '2.5rem', fontWeight: '700', color: '#2d3748' }}>
                              {photosSummary.summary.totalPhotos}
                            </div>
                            <div style={{ fontSize: '0.875rem', color: '#38a169', marginTop: '0.5rem', fontWeight: '600' }}>
                              R$ {metrics.totalRevenue?.toLocaleString('pt-BR', {minimumFractionDigits: 2}) || '0,00'}
                            </div>
                          </div>

                          <div style={{ 
                            textAlign: 'center', 
                            padding: '1.5rem', 
                            background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)', 
                            borderRadius: '12px',
                            boxShadow: '0 2px 8px rgba(102, 126, 234, 0.1)'
                          }}>
                            <div style={{ fontSize: '0.875rem', color: '#667eea', marginBottom: '0.5rem', fontWeight: '600' }}>
                              💾 Digital
                            </div>
                            <div style={{ fontSize: '2.5rem', fontWeight: '700', color: '#667eea' }}>
                              {photosSummary.summary.digitalPhotos}
                            </div>
                            <div style={{ fontSize: '0.875rem', color: '#a0aec0', marginTop: '0.5rem' }}>
                              {((photosSummary.summary.digitalPhotos / photosSummary.summary.totalPhotos) * 100).toFixed(1)}% do total
                            </div>
                          </div>

                          <div style={{ 
                            textAlign: 'center', 
                            padding: '1.5rem', 
                            background: 'linear-gradient(135deg, #fff5f5 0%, #fed7d7 100%)', 
                            borderRadius: '12px',
                            boxShadow: '0 2px 8px rgba(245, 87, 108, 0.1)'
                          }}>
                            <div style={{ fontSize: '0.875rem', color: '#f5576c', marginBottom: '0.5rem', fontWeight: '600' }}>
                              🖨️ Impressa
                            </div>
                            <div style={{ fontSize: '2.5rem', fontWeight: '700', color: '#f5576c' }}>
                              {photosSummary.summary.physicalPhotos}
                            </div>
                            <div style={{ fontSize: '0.875rem', color: '#a0aec0', marginTop: '0.5rem' }}>
                              {((photosSummary.summary.physicalPhotos / photosSummary.summary.totalPhotos) * 100).toFixed(1)}% do total
                            </div>
                          </div>
                        </div>

                        {/* Divisor */}
                        <div style={{ borderTop: '2px solid #e2e8f0', margin: '1.5rem 0' }}></div>

                        {/* Tabs de Fotógrafos/Editores */}
                        <div style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'space-between',
                          marginBottom: '1.5rem'
                        }}>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              onClick={() => setPhotoEditorTab('photographers')}
                              style={{
                                padding: '0.75rem 1.5rem',
                                background: photoEditorTab === 'photographers' ? '#0092ff' : 'transparent',
                                color: photoEditorTab === 'photographers' ? 'white' : '#718096',
                                border: 'none',
                                borderBottom: photoEditorTab === 'photographers' ? '3px solid #667eea' : '3px solid transparent',
                                cursor: 'pointer',
                                fontWeight: '600',
                                fontSize: '0.95rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                transition: 'all 0.2s',
                                borderRadius: '8px 8px 0 0'
                              }}
                            >
                              <Camera size={18} />
                              Fotógrafos
                            </button>
                            
                            <button
                              onClick={() => setPhotoEditorTab('editors')}
                              style={{
                                padding: '0.75rem 1.5rem',
                                background: photoEditorTab === 'editors' ? '#0092ff' : 'transparent',
                                color: photoEditorTab === 'editors' ? 'white' : '#718096',
                                border: 'none',
                                borderBottom: photoEditorTab === 'editors' ? '3px solid #667eea' : '3px solid transparent',
                                cursor: 'pointer',
                                fontWeight: '600',
                                fontSize: '0.95rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                transition: 'all 0.2s',
                                borderRadius: '8px 8px 0 0'
                              }}
                            >
                              <Edit3 size={18} />
                              Editores
                            </button>
                          </div>

                          {/* Badge com total */}
                          <div style={{
                            background: '#eef2ff',
                            color: '#0092ff',
                            padding: '0.5rem 1rem',
                            borderRadius: '20px',
                            fontSize: '0.875rem',
                            fontWeight: '600'
                          }}>
                            {photoEditorTab === 'photographers' ? photographersRanking.length : editorsRanking.length} {photoEditorTab === 'photographers' ? 'Fotógrafos' : 'Editores'}
                          </div>
                        </div>

                        {/* Conteúdo das Tabs */}
                        {(photoEditorTab === 'photographers' ? photographersRanking : editorsRanking).length > 0 ? (
                          <div style={{ 
                            display: 'grid', 
                            gridTemplateColumns: '1fr 1fr', 
                            gap: '2rem',
                            alignItems: 'center',
                            minHeight: '400px'
                          }}>
                            {/* Gráfico de Pizza */}
                            <div style={{ position: 'relative' }}>
                              <ResponsiveContainer width="100%" height={400}>
                                <PieChart>
                                  <Pie
                                    data={(photoEditorTab === 'photographers' ? photographersRanking : editorsRanking).slice(0, 8).map(item => ({
                                      name: item.photographer_name || item.editor_name,
                                      value: item.totalPhotos,
                                      digitalPhotos: item.digitalPhotos,
                                      printedPhotos: item.printedPhotos
                                    }))}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={80}
                                    outerRadius={140}
                                    paddingAngle={3}
                                    dataKey="value"
                                  >
                                    {(photoEditorTab === 'photographers' ? photographersRanking : editorsRanking).slice(0, 8).map((entry, index) => (
                                      <Cell 
                                        key={`cell-${index}`} 
                                        fill={COLORS[index % COLORS.length]}
                                        style={{ 
                                          filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))'
                                        }}
                                      />
                                    ))}
                                  </Pie>
                                  <Tooltip 
                                    content={({ active, payload }) => {
                                      if (active && payload && payload.length) {
                                        const data = payload[0].payload;
                                        return (
                                          <div style={{
                                            background: 'white',
                                            padding: '1rem',
                                            borderRadius: '8px',
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                                            border: '1px solid #e2e8f0'
                                          }}>
                                            <div style={{ fontWeight: 'bold', marginBottom: '0.5rem', color: '#2d3748' }}>
                                              {data.name}
                                            </div>
                                            <div style={{ color: '#2d3748', fontWeight: '600', fontSize: '1.1rem' }}>
                                              {data.value} fotos
                                            </div>
                                            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', fontSize: '0.9rem' }}>
                                              <div>
                                                <span style={{ color: '#667eea' }}>💾 {data.digitalPhotos}</span>
                                              </div>
                                              <div>
                                                <span style={{ color: '#f5576c' }}>🖨️ {data.printedPhotos}</span>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      }
                                      return null;
                                    }}
                                  />
                                </PieChart>
                              </ResponsiveContainer>

                              {/* Total no centro */}
                              <div style={{
                                position: 'absolute',
                                top: '50%',
                                left: '50%',
                                transform: 'translate(-50%, -50%)',
                                textAlign: 'center',
                                pointerEvents: 'none',
                                zIndex: 1
                              }}>
                                <div style={{ fontSize: '2rem', fontWeight: '700', color: '#0092ff' }}>
                                  {(photoEditorTab === 'photographers' ? photographersRanking : editorsRanking)
                                    .reduce((sum, item) => sum + item.totalPhotos, 0).toLocaleString()}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#718096', marginTop: '0.25rem' }}>
                                  fotos
                                </div>
                              </div>
                            </div>

                            {/* Ranking - Lado Direito */}
                            <div style={{ 
                              height: '350px', 
                              overflowY: 'auto',
                              paddingRight: '0.5rem'
                            }}>
                              <div style={{ 
                                fontSize: '0.875rem', 
                                fontWeight: '600', 
                                color: '#718096', 
                                marginBottom: '1rem',
                                display: 'grid',
                                gridTemplateColumns: '2fr 1fr 1fr 1fr',
                                gap: '0.5rem',
                                paddingBottom: '0.5rem',
                                borderBottom: '2px solid #e2e8f0'
                              }}>
                                <span>{photoEditorTab === 'photographers' ? 'Fotógrafo' : 'Editor'}</span>
                                <span style={{ textAlign: 'center' }}>Total</span>
                                <span style={{ textAlign: 'center' }}>💾</span>
                                <span style={{ textAlign: 'center' }}>🖨️</span>
                              </div>
                              
                              {(photoEditorTab === 'photographers' ? photographersRanking : editorsRanking).map((person, index) => {
                                const name = person.photographer_name || person.editor_name;
                                return (
                                  <div
                                    key={person.photographer_id || person.editor_id}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '1rem',
                                      padding: '0.875rem',
                                      marginBottom: '0.5rem',
                                      borderRadius: '8px',
                                      background: index < 3 ? '#f7fafc' : 'white',
                                      border: `1px solid ${index < 3 ? '#e2e8f0' : 'transparent'}`,
                                      transition: 'all 0.2s'
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.background = '#eef2ff';
                                      e.currentTarget.style.transform = 'translateX(4px)';
                                      e.currentTarget.style.borderColor = '#667eea';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.background = index < 3 ? '#f7fafc' : 'white';
                                      e.currentTarget.style.transform = 'translateX(0)';
                                      e.currentTarget.style.borderColor = index < 3 ? '#e2e8f0' : 'transparent';
                                    }}
                                  >
                                    <div style={{
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '50%',
                                      background: index === 0 ? 'linear-gradient(135deg, #ffd700 0%, #ffed4e 100%)' :
                                                  index === 1 ? 'linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%)' :
                                                  index === 2 ? 'linear-gradient(135deg, #cd7f32 0%, #e8a87c 100%)' :
                                                  '#e2e8f0',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontWeight: 'bold',
                                      fontSize: '0.875rem',
                                      color: index < 3 ? '#2d3748' : '#718096',
                                      flexShrink: 0
                                    }}>
                                      {index === 0 ? '1' : index === 1 ? '2' : index === 2 ? '3' : index + 1}
                                    </div>

                                    <div style={{
                                      width: '4px',
                                      height: '32px',
                                      borderRadius: '2px',
                                      background: COLORS[index % COLORS.length],
                                      flexShrink: 0
                                    }}></div>

                                    <div style={{ 
                                      flex: 1, 
                                      display: 'grid',
                                      gridTemplateColumns: '2fr 1fr 1fr 1fr',
                                      gap: '0.5rem',
                                      alignItems: 'center'
                                    }}>
                                      <div style={{
                                        fontWeight: '600',
                                        color: '#2d3748',
                                        fontSize: '0.9rem',
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis'
                                      }}>
                                        {name}
                                      </div>

                                      <div style={{ textAlign: 'center' }}>
                                        <div style={{ fontWeight: '700', color: '#2d3748', fontSize: '1rem' }}>
                                          {person.totalPhotos}
                                        </div>
                                      </div>

                                      <div style={{ textAlign: 'center' }}>
                                        <div style={{ fontWeight: '600', color: '#667eea', fontSize: '0.9rem' }}>
                                          {person.digitalPhotos}
                                        </div>
                                      </div>

                                      <div style={{ textAlign: 'center' }}>
                                        <div style={{ fontWeight: '600', color: '#f5576c', fontSize: '0.9rem' }}>
                                          {person.printedPhotos}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <LoadingContainer>Sem dados para exibir</LoadingContainer>
                        )}
                      </ChartCard>
                    )}

              {/* Performance de Vendedores */}
                <ChartCardVendedor style={{ gridColumn: 'span 2' }}>
                  <ChartTitle>
                    Performance de Vendedores 
                  </ChartTitle>
                  {sellerRevenueData.length > 0 ? (
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                      gap: '2rem',
                      alignItems: 'center',
                      gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                      width: '100%'
                    }}>
                      {/* Gráfico de Pizza - Lado Esquerdo */}
                      <div style={{ 
                          position: 'relative',
                          display: 'flex',
                          justifyContent: 'center',
                          width: '100%'
                        }}>
                        <ResponsiveContainer width="100%" height={400}>
                          <PieChart>
                            <Pie
                              data={sellerRevenueData}
                              cx="50%"
                              cy="50%"
                              innerRadius={80}
                              outerRadius={140}
                              paddingAngle={3}
                              dataKey="value"
                              onClick={(data) => {
                                const seller = sellersRanking.find(s => s.sellerName === data.name);
                                if (seller) {
                                  handleSellerClick(seller);
                                }
                              }}
                              style={{ cursor: 'pointer' }}
                            >
                              {sellerRevenueData.map((entry, index) => (
                                <Cell 
                                  key={`seller-${index}`} 
                                  fill={COLORS[index % COLORS.length]}
                                  style={{ 
                                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))',
                                    transition: 'all 0.3s'
                                  }}
                                />
                              ))}
                            </Pie>
                            <Tooltip 
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  const seller = payload[0].payload;
                                  return (
                                    <div style={{
                                      background: 'white',
                                      padding: '1rem',
                                      borderRadius: '8px',
                                      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                                      border: '1px solid #e2e8f0'
                                    }}>
                                      <div style={{ fontWeight: 'bold', marginBottom: '0.5rem', color: '#2d3748' }}>
                                        {seller.name}
                                      </div>
                                      <div style={{ color: '#38a169', fontWeight: '600', fontSize: '1.1rem' }}>
                                        {seller.value}% da receita
                                      </div>
                                      <div style={{ color: '#667eea', marginTop: '0.25rem' }}>
                                        R$ {seller.revenue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                                      </div>
                                      <div style={{ color: '#718096', fontSize: '0.875rem' }}>
                                        {seller.sales} vendas
                                      </div>
                                      <div style={{
                                        marginTop: '0.5rem',
                                        paddingTop: '0.5rem',
                                        borderTop: '1px solid #e2e8f0',
                                        fontSize: '0.75rem',
                                        color: '#667eea',
                                        fontWeight: '600'
                                      }}>
                                        🖱️ Clique para ver comparativo detalhado
                                      </div>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>                                                
                      </div>

                      {/* Ranking - Lado Direito */}
                      <div style={{ 
                        height: '600px', 
                        overflowY: 'auto',
                        paddingRight: '0.5rem',
                        width: '100%'
                      }}>
                        <div style={{ 
                          fontSize: '0.875rem', 
                          fontWeight: '600', 
                          color: '#718096', 
                          marginBottom: '1rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          paddingBottom: '0.5rem',
                          borderBottom: '2px solid #e2e8f0'
                        }}>
                          <span>Vendedor</span>
                          <span>Receita</span>
                        </div>
                        
                        {sellersRanking
                          .sort((a, b) => (parseFloat(b.totalRevenue) || 0) - (parseFloat(a.totalRevenue) || 0))
                          .map((seller, index) => {
                            return (
                              <div
                                key={seller.photographer_id}
                                onClick={() => handleSellerClick(seller)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '1rem',
                                  padding: '0.875rem',
                                  marginBottom: '0.5rem',
                                  borderRadius: '8px',
                                  background: index < 3 ? '#f7fafc' : 'white',
                                  border: `1px solid ${index < 3 ? '#e2e8f0' : 'transparent'}`,
                                  cursor: 'pointer',
                                  transition: 'all 0.2s',
                                  position: 'relative'
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.background = '#eef2ff';
                                  e.currentTarget.style.transform = 'translateX(4px)';
                                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.2)';
                                  e.currentTarget.style.borderColor = '#667eea';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.background = index < 3 ? '#f7fafc' : 'white';
                                  e.currentTarget.style.transform = 'translateX(0)';
                                  e.currentTarget.style.boxShadow = 'none';
                                  e.currentTarget.style.borderColor = index < 3 ? '#e2e8f0' : 'transparent';
                                }}
                              >
                                {/* Ícone de clique */}
                                <div style={{
                                  position: 'absolute',
                                  top: '0.5rem',
                                  right: '0.5rem',
                                  fontSize: '0.7rem',
                                  color: '#667eea',
                                  opacity: 0.6
                                }}>
                                  🔍
                                </div>

                                {/* Posição */}
                                <div style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '50%',
                                  background: index === 0 ? 'linear-gradient(135deg, #ffd700 0%, #ffed4e 100%)' :
                                              index === 1 ? 'linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%)' :
                                              index === 2 ? 'linear-gradient(135deg, #cd7f32 0%, #e8a87c 100%)' :
                                              '#e2e8f0',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: 'bold',
                                  fontSize: '0.875rem',
                                  color: index < 3 ? '#2d3748' : '#718096',
                                  flexShrink: 0,
                                  boxShadow: index < 3 ? '0 2px 4px rgba(0,0,0,0.1)' : 'none'
                                }}>
                                  {index === 0 ? '1' : index === 1 ? '2' : index === 2 ? '3' : index + 1}
                                </div>

                                {/* Indicador de cor */}
                                <div style={{
                                  width: '4px',
                                  height: '32px',
                                  borderRadius: '2px',
                                  background: COLORS[index % COLORS.length],
                                  flexShrink: 0
                                }}></div>

                                {/* Nome do Vendedor */}
                                <div style={{ 
                                  flex: 1, 
                                  minWidth: 0,
                                  fontWeight: '600',
                                  color: '#2d3748',
                                  fontSize: '0.9rem',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}>
                                  {seller.sellerName}
                                </div>

                                {/* Valor */}
                                <div style={{
                                  textAlign: 'right',
                                  flexShrink: 0
                                }}>
                                  <div style={{
                                    fontWeight: '700',
                                    color: '#38a169',
                                    fontSize: '1rem'
                                  }}>
                                    R$ {(parseFloat(seller.totalRevenue) / 1000).toFixed(1)}k
                                  </div>
                                  <div style={{
                                    fontSize: '0.7rem',
                                    color: '#a0aec0',
                                    marginTop: '0.125rem'
                                  }}>
                                    R$ {parseFloat(seller.totalRevenue || 0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  ) : (
                    <LoadingContainer>Sem dados para exibir</LoadingContainer>
                  )}
                </ChartCardVendedor>

            {/* Modal de Comparativo do Vendedor */}
            <SellerModal />
                <ChartCard style={{ gridColumn: 'span 2' }}>
                <ChartTitle>
                  Vendas por Hora do Dia
                  {dateRange.start === dateRange.end && dateRange.start === getTodayDate() && (
                    <span style={{fontSize: '0.875rem', fontWeight: 'normal', color: '#718096'}}>
                      {' '}- Hoje vs Ontem
                    </span>
                  )}
                </ChartTitle>
                
                {hourlyData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={400}>
                      <LineChart 
                        data={hourlyData.filter(h => h.hourNumber >= 8 || h.hourNumber === 0)}
                        margin={{ top: 10, right: 30, left: 10, bottom: 30 }}
                      >
                        <defs>
                          <linearGradient id="colorCurrentSales" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#667eea" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#667eea" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorPreviousSales" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#a0aec0" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#a0aec0" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        
                        <CartesianGrid 
                          strokeDasharray="3 3" 
                          stroke="#e2e8f0" 
                          vertical={false}
                        />
                        
                        <XAxis 
                          dataKey="hour" 
                          stroke="#a0aec0"
                          tick={{ fontSize: 11, fill: '#718096' }}
                          tickLine={false}
                          axisLine={{ stroke: '#e2e8f0' }}
                        />
                        
                        <YAxis 
                          stroke="#a0aec0"
                          tick={{ fontSize: 11, fill: '#718096' }}
                          tickLine={false}
                          axisLine={{ stroke: '#e2e8f0' }}
                          label={{ 
                            value: 'Vendas', 
                            angle: -90, 
                            position: 'insideLeft',
                            style: { fontSize: 12, fill: '#718096' }
                          }}
                        />
                        
                        <Tooltip 
                          contentStyle={{ 
                            background: 'white', 
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                            padding: '12px'
                          }}
                          labelStyle={{ 
                            fontWeight: '600', 
                            color: '#2d3748',
                            marginBottom: '8px'
                          }}
                          formatter={(value, name) => {
                            if (name === 'currentSales') {
                              return [
                                <span style={{ color: '#667eea', fontWeight: '600' }}>
                                  {value} {value === 1 ? 'venda' : 'vendas'}
                                </span>, 
                                'Hoje'
                              ];
                            }
                            if (name === 'previousSales') {
                              return [
                                <span style={{ color: '#a0aec0', fontWeight: '600' }}>
                                  {value} {value === 1 ? 'venda' : 'vendas'}
                                </span>, 
                                'Ontem'
                              ];
                            }
                            return [value, name];
                          }}
                          labelFormatter={(hour) => `Horário: ${hour}`}
                        />
                        
                        <Legend 
                          verticalAlign="top"
                          height={36}
                          iconType="line"
                          formatter={(value) => {
                            if (value === 'currentSales') return 'Hoje';
                            if (value === 'previousSales') return 'Ontem';
                            return value;
                          }}
                        />
                        
                        {/* Linha do dia anterior (cinza) */}
                        <Line 
                          type="monotone"
                          dataKey="previousSales" 
                          stroke="#f2a73d" 
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          dot={false}
                          activeDot={{ r: 5, fill: '#a0aec0', stroke: '#fff', strokeWidth: 2 }}
                          fill="url(#colorPreviousSales)"
                        />
                        
                        {/* Linha do dia atual (azul) */}
                        <Line 
                          type="monotone"
                          dataKey="currentSales" 
                          stroke="#0092ff" 
                          strokeWidth={3}
                          dot={{ 
                            fill: '#667eea', 
                            strokeWidth: 2, 
                            r: 4,
                            stroke: '#fff'
                          }}
                          activeDot={{ 
                            r: 6, 
                            fill: '#667eea',
                            stroke: '#fff',
                            strokeWidth: 2
                          }}
                          fill="url(#colorCurrentSales)"
                        />
                      </LineChart>
                      
                    </ResponsiveContainer>

                    {/* Estatísticas resumidas */}
                    <div style={{
                      padding: '1rem', 
                      borderTop: '1px solid #e2e8f0', 
                      display: 'grid', 
                      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', 
                      gap: '1rem',
                      background: '#f7fafc',
                      borderRadius: '0 0 12px 12px'
                    }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ color: '#718096', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                          Total Hoje
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#667eea' }}>
                          {hourlyData.reduce((sum, h) => sum + h.currentSales, 0).toLocaleString()}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#a0aec0', marginTop: '0.125rem' }}>
                          vendas
                        </div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ color: '#718096', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                          Total Ontem
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#a0aec0' }}>
                          {hourlyData.reduce((sum, h) => sum + h.previousSales, 0).toLocaleString()}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#a0aec0', marginTop: '0.125rem' }}>
                          vendas
                        </div>
                      </div>

                      <div style={{ textAlign: 'center' }}>
                        <div style={{ color: '#718096', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                          Variação
                        </div>
                        <div style={{ 
                          fontWeight: '700', 
                          fontSize: '1.25rem', 
                          color: hourlyData.reduce((sum, h) => sum + h.currentSales, 0) >= hourlyData.reduce((sum, h) => sum + h.previousSales, 0) ? '#38a169' : '#e53e3e' 
                        }}>
                          {(() => {
                            const today = hourlyData.reduce((sum, h) => sum + h.currentSales, 0);
                            const yesterday = hourlyData.reduce((sum, h) => sum + h.previousSales, 0);
                            const change = yesterday > 0 ? Math.round(((today - yesterday) / yesterday) * 100) : 0;
                            return `${change >= 0 ? '+' : ''}${change}%`;
                          })()}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#a0aec0', marginTop: '0.125rem' }}>
                          vs ontem
                        </div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ color: '#718096', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                          Horário de Pico
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#667eea' }}>
                          {hourlyData.reduce((max, current) => 
                            current.currentSales > max.currentSales ? current : max, hourlyData[0]
                          )?.hour || '--'}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#a0aec0', marginTop: '0.125rem' }}>
                          {hourlyData.reduce((max, current) => 
                            current.currentSales > max.currentSales ? current : max, hourlyData[0]
                          )?.currentSales || 0} vendas
                        </div>
                      </div>
                      
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ color: '#718096', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                          Receita Hoje
                        </div>
                        <div style={{ fontWeight: '700', fontSize: '1.25rem', color: '#38a169' }}>
                          R$ {(hourlyData.reduce((sum, h) => sum + h.currentRevenue, 0) / 1000).toFixed(1)}k
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#a0aec0', marginTop: '0.125rem' }}>
                          R$ {hourlyData.reduce((sum, h) => sum + h.currentRevenue, 0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{
                    padding: '4rem 2rem', 
                    textAlign: 'center', 
                    color: '#a0aec0',
                    background: '#f7fafc',
                    borderRadius: '8px',
                    margin: '1rem'
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📊</div>
                    <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>
                      {dateRange.start === dateRange.end && dateRange.start === getTodayDate() 
                        ? 'Sem vendas registradas hoje ainda' 
                        : 'Sem dados para exibir no período selecionado'}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#cbd5e0' }}>
                      As vendas aparecerão aqui assim que forem registradas
                    </div>
                  </div>
                )}
              </ChartCard>
              </ChartsGrid>             
                        {/* Ranking de Operações */}
                  <RankingGrid>
                     <div style={{ gridColumn: '1 / -1', width: '100%' }}>
                      <ChartCard>
                         <ChartTitle>🏆 Ranking de Performance por Operação</ChartTitle>
                          {operationsRanking.length > 0 ? (
                          <div style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '1rem',
                          padding: '0.5rem 0',
                          width: '100%',
                          justifyContent: 'center',
                          alignItems: 'stretch'
                        }}>
                          {operationsRanking.map((operation, index) => (
                            <div 
                              key={operation.operation_id} 
                              style={{
                                background: index < 3 ? '#f7fafc' : 'white',
                                padding: '1rem',
                                borderRadius: '10px',
                                border: index === 0 ? '2px solid #ffd700' : 
                                      index === 1 ? '2px solid #c0c0c0' : 
                                      index === 2 ? '2px solid #cd7f32' : 
                                      '1px solid #e2e8f0',
                                boxShadow: index < 3 ? '0 2px 8px rgba(0,0,0,0.06)' : '0 1px 3px rgba(0,0,0,0.03)',
                                transition: 'all 0.2s',
                                cursor: 'pointer',
                                position: 'relative',
                                width: '100%',
                                minWidth: '280px',
                                maxWidth: '350px',
                                flex: '1 1 280px'  
                              }}
                  
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'translateY(-2px)';
                              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = index < 3 ? '0 2px 8px rgba(0,0,0,0.06)' : '0 1px 3px rgba(0,0,0,0.03)';
                            }}
                          >
                            {/* Badge de posição */}
                            <div style={{
                              position: 'absolute',
                              top: '-8px',
                              left: '0.75rem',
                              width: '36px',
                              height: '36px',
                              borderRadius: '50%',
                              background: index === 0 ? 'linear-gradient(135deg, #ffd700 0%, #ffed4e 100%)' :
                                        index === 1 ? 'linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%)' :
                                        index === 2 ? 'linear-gradient(135deg, #cd7f32 0%, #e8a87c 100%)' :
                                        'linear-gradient(135deg, #e2e8f0 0%, #cbd5e0 100%)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 'bold',
                              fontSize: '1rem',
                              color: index < 3 ? '#2d3748' : '#718096',
                              boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                              border: '2px solid white'
                            }}>
                              {index === 0 ? '1' : index === 1 ? '2' : index === 2 ? '3' : index + 1}
                            </div>

                            {/* Cabeçalho */}
                            <div style={{ marginTop: '1.25rem', marginBottom: '0.75rem' }}>
                              <div style={{
                                fontSize: '0.95rem',
                                fontWeight: '700',
                                color: '#2d3748',
                                marginBottom: '0.25rem',
                                lineHeight: '1.3'
                              }}>
                                {operation.operation_name}
                              </div>
                              {(() => {
                                const opInfo = operations.find(op => op.id === operation.operation_id);
                                const abbr = opInfo?.abbreviation;
                                return abbr ? (
                                  <div style={{
                                    fontSize: '0.7rem',
                                    color: '#667eea',
                                    fontWeight: '600',
                                    background: '#eef2ff',
                                    padding: '0.15rem 0.5rem',
                                    borderRadius: '8px',
                                    display: 'inline-block'
                                  }}>
                                    {abbr}
                                  </div>
                                ) : null;
                              })()}
                            </div>

                            {/* Métricas principais */}
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 1fr',
                              gap: '0.5rem',
                              marginBottom: '0.75rem'
                            }}>
                              <div style={{
                                background: 'linear-gradient(135deg, #38a169 0%, #2f855a 100%)',
                                padding: '0.6rem',
                                borderRadius: '6px',
                                color: 'white'
                              }}>
                                <div style={{ fontSize: '0.65rem', opacity: 0.9, marginBottom: '0.15rem' }}>
                                  Receita
                                </div>
                                <div style={{ fontSize: '1.1rem', fontWeight: '700' }}>
                                  R$ {(Number(operation.total_revenue || 0) / 1000).toFixed(1)}k
                                </div>
                              </div>

                              <div style={{
                                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                padding: '0.6rem',
                                borderRadius: '6px',
                                color: 'white'
                              }}>
                                <div style={{ fontSize: '0.65rem', opacity: 0.9, marginBottom: '0.15rem' }}>
                                  Vendas
                                </div>
                                <div style={{ fontSize: '1.1rem', fontWeight: '700' }}>
                                  {Number(operation.total_orders || 0)}
                                </div>
                              </div>
                            </div>

                            {/* Métricas secundárias */}
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr',
                              gap: '0.4rem',
                              paddingTop: '0.75rem',
                              borderTop: '1px solid #e2e8f0',
                              fontSize: '0.75rem'
                            }}>
                              <div>
                                <div style={{ color: '#718096', marginBottom: '0.15rem' }}>
                                  Ticket Médio
                                </div>
                                <div style={{ fontWeight: '600', color: '#2d3748', fontSize: '0.85rem' }}>
                                  R$ {(
                                    Number(operation.total_revenue || 0) /
                                    Math.max(1, Number(operation.total_orders || 0))
                                  ).toFixed(2)}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <LoadingContainer>Sem dados para exibir</LoadingContainer>
                    )}
                  </ChartCard>
                </div>
              </RankingGrid>
            </>
          )}
        </div>
      </MainContent>
    </Container>
  );
};

export default Dashboard;
  const SkeletonLoader = () => (
    <MetricsGrid>
      {[...Array(4)].map((_, i) => (
        <div key={i} style={{
          background: 'white',
          borderRadius: '12px',
          padding: '1rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
        }}>
          <div style={{ height: '18px', width: '40%', background: '#edf2f7', borderRadius: '6px', marginBottom: '0.75rem' }}></div>
          <div style={{ height: '28px', width: '60%', background: '#e2e8f0', borderRadius: '8px' }}></div>
        </div>
      ))}
    </MetricsGrid>
  );
