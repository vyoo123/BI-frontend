import React, { useState, useEffect, useCallback } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ComposedChart, Cell } from 'recharts';
import { TrendingUp, TrendingDown, Users, Camera, Award, Filter, Calendar, Loader, AlertTriangle, ChevronDown, ArrowUp, ArrowDown, Minus, Star, Activity, Target, BarChart3 } from 'lucide-react';

// Importar estilos do Dashboard (reutilizar)
import { 
  Container,
  MainContent, 
  ChartCard,
  ChartTitle,
  ChartsGrid,
  MetricCard,
  MetricChange,
  MetricHeader,
  MetricIcon,
  MetricLabel,
  MetricValue,
  MetricsGrid,
  PageTitle,
  HeaderContainer,
  HeaderLogo,
  HeaderContent,
  FilterGroup,
  FilterLabel,
  DateInput,
  StatusIndicator,
  LoadingContainer,
  ErrorContainer,
  LoadingSpinner
} from '../styles/StylesDashboard';

const AnalysisPage = (props) => {
  const [selectedOperation, setSelectedOperation] = useState('all');
  const [currentPeriod, setCurrentPeriod] = useState({
    start: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [previousPeriod, setPreviousPeriod] = useState({
    start: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [operations, setOperations] = useState([]);
  const [analysisData, setAnalysisData] = useState(null);
  const [selectedSeller, setSelectedSeller] = useState(null);

  const API_BASE_URL = 'http://localhost:3001/api';

  // Carregar operações
  const loadOperations = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/operations`);
      if (response.ok) {
        const operationsData = await response.json();
        setOperations(operationsData);
      }
    } catch (err) {
      console.error('Erro ao carregar operações:', err);
    }
  }, []);

  // Carregar análise comparativa
  const loadAnalysis = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        operation: selectedOperation,
        currentStart: currentPeriod.start,
        currentEnd: currentPeriod.end,
        previousStart: previousPeriod.start,
        previousEnd: previousPeriod.end
      });

      const response = await fetch(`${API_BASE_URL}/comparative-analysis?${params}`);
      
      if (!response.ok) {
        throw new Error(`Erro ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      setAnalysisData(data);

    } catch (err) {
      console.error('Erro ao carregar análise:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedOperation, currentPeriod, previousPeriod]);

  useEffect(() => {
    loadOperations();
  }, [loadOperations]);

  useEffect(() => {
    if (operations.length > 0) {
      loadAnalysis();
    }
  }, [loadAnalysis, operations.length]);

  // Componente para mostrar variação
  const ChangeIndicator = ({ value, suffix = '%', reverse = false }) => {
    const isPositive = reverse ? value < 0 : value > 0;
    const isNeutral = value === 0;
    
    return (
      <span style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.25rem',
        color: isNeutral ? '#718096' : isPositive ? '#38a169' : '#e53e3e',
        fontWeight: '600'
      }}>
        {!isNeutral && (isPositive ? <ArrowUp size={16} /> : <ArrowDown size={16} />)}
        {isNeutral && <Minus size={16} />}
        {Math.abs(value)}{suffix}
      </span>
    );
  };

  // Componente para cartão de métrica personalizado
  const CustomMetricCard = ({ title, currentValue, previousValue, change, icon: Icon, format = 'number', suffix = '' }) => (
    <MetricCard>
      <MetricHeader>
        <div>
          <MetricValue>
            {format === 'currency' ? `R$ ${currentValue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}` 
             : format === 'percentage' ? `${currentValue}%`
             : currentValue.toLocaleString()}{suffix}
          </MetricValue>
          <MetricLabel>{title}</MetricLabel>
          <MetricChange positive={change >= 0}>
            <ChangeIndicator value={change} />
            <span style={{fontSize: '0.75rem', marginLeft: '0.5rem'}}>
              vs anterior: {format === 'currency' ? `R$ ${previousValue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}` 
                          : format === 'percentage' ? `${previousValue}%`
                          : previousValue.toLocaleString()}{suffix}
            </span>
          </MetricChange>
        </div>
        <MetricIcon bgColor="#667eea">
          <Icon size={24} color="white" />
        </MetricIcon>
      </MetricHeader>
    </MetricCard>
  );

  // Componente para análise de vendedor
  const SellerAnalysisCard = ({ seller, rank }) => (
    <div style={{
      background: 'white',
      padding: '1rem',
      borderRadius: '8px',
      border: `2px solid ${seller.status === 'new' ? '#38a169' : seller.status === 'inactive' ? '#e53e3e' : '#e2e8f0'}`,
      cursor: 'pointer',
      transition: 'all 0.2s',
      ':hover': { boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }
    }}
    onClick={() => setSelectedSeller(seller)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.75rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{
              background: rank <= 3 ? '#ffd700' : '#e2e8f0',
              color: rank <= 3 ? '#744210' : '#718096',
              padding: '0.25rem 0.5rem',
              borderRadius: '6px',
              fontSize: '0.75rem',
              fontWeight: 'bold'
            }}>
              #{rank}
            </span>
            <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: '600' }}>{seller.sellerName}</h4>
          </div>
          
          {seller.status === 'new' && (
            <span style={{ color: '#38a169', fontSize: '0.75rem', fontWeight: '500' }}>• Novo vendedor</span>
          )}
          {seller.status === 'inactive' && (
            <span style={{ color: '#e53e3e', fontSize: '0.75rem', fontWeight: '500' }}>• Inativo neste período</span>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.875rem' }}>
        <div>
          <span style={{ color: '#718096' }}>Receita:</span>
          <div style={{ fontWeight: '600', color: '#2d3748' }}>
            R$ {seller.current.totalRevenue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
          </div>
          <ChangeIndicator value={seller.changes.revenueChange} suffix="%" />
        </div>
        
        <div>
          <span style={{ color: '#718096' }}>Vendas:</span>
          <div style={{ fontWeight: '600', color: '#2d3748' }}>
            {seller.current.totalSales}
          </div>
          <ChangeIndicator value={seller.changes.salesChange} suffix="%" />
        </div>
        
        <div>
          <span style={{ color: '#718096' }}>Fotos:</span>
          <div style={{ fontWeight: '600', color: '#2d3748' }}>
            {seller.current.totalPhotos}
          </div>
          <ChangeIndicator value={seller.changes.photosChange} suffix="%" />
        </div>
        
        <div>
          <span style={{ color: '#718096' }}>Ticket Médio:</span>
          <div style={{ fontWeight: '600', color: '#2d3748' }}>
            R$ {seller.current.avgTicket.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
          </div>
          <ChangeIndicator value={seller.changes.avgTicketChange} suffix="%" />
        </div>
      </div>
    </div>
  );

  if (loading && !analysisData) {
    return (
      <Container>
        <HeaderContainer>
          <HeaderLogo>Vyoo - Análise</HeaderLogo>
          <StatusIndicator>
            <LoadingSpinner />
            Carregando análise...
          </StatusIndicator>
        </HeaderContainer>
        <MainContent>
          <LoadingContainer>
            <LoadingSpinner />
            Carregando dados da análise comparativa...
          </LoadingContainer>
        </MainContent>
      </Container>
    );
  }

  return (
    <Container>
      <HeaderContainer>
        <HeaderLogo>
          <button
            onClick={() => props?.onNavigate && props.onNavigate('dashboard')}
            style={{
              background: 'transparent',
              color: 'white',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '1.5rem',
              fontWeight: 'bold',
              padding: 0,
              marginRight: '1rem'
            }}
            title="Voltar ao Dashboard"
          >
            <BarChart3 size={20} />
          </button>
          
        </HeaderLogo>
        
        <HeaderContent style={{
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginLeft: '2rem'
        }}>
          {/* Operação */}
          <FilterGroup style={{minWidth: '150px'}}>
            <FilterLabel>
              <Filter size={16} />
              Operação:
            </FilterLabel>
            <select 
              value={selectedOperation}
              onChange={(e) => setSelectedOperation(e.target.value)}
              style={{
                padding: '0.5rem',
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '6px',
                background: 'rgba(255,255,255,0.1)',
                color: 'white',
                fontSize: '0.875rem',
                minWidth: '150px'
              }}
            >
              {operations.map(op => (
                <option key={op.id} value={op.id} style={{color: '#000'}}>{op.name}</option>
              ))}
            </select>
          </FilterGroup>

          {/* Período Atual - Compacto */}
          <FilterGroup style={{minWidth: '280px'}}>
            <FilterLabel>
              <Calendar size={16} />
              Atual:
            </FilterLabel>           
            <input
              type="date"
              value={currentPeriod.start}
              onChange={(e) => setCurrentPeriod({...currentPeriod, start: e.target.value})}
              style={{
                padding: '0.5rem',
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '6px',
                background: 'rgba(255,255,255,0.1)',
                color: 'white',
                fontSize: '0.75rem',
                width: '110px'
              }}
            />
            <span style={{color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem'}}>→</span>
            <input
              type="date"
              value={currentPeriod.end}
              onChange={(e) => setCurrentPeriod({...currentPeriod, end: e.target.value})}
              style={{
                padding: '0.5rem',
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '6px',
                background: 'rgba(255,255,255,0.1)',
                color: 'white',
                fontSize: '0.75rem',
                width: '110px'
              }}
            />
          </FilterGroup>

          {/* Período Anterior - Compacto */}
          <FilterGroup style={{minWidth: '280px'}}>
            <FilterLabel>
              <Calendar size={16} />
              Comparar:
            </FilterLabel>           
            <input
              type="date"
              value={previousPeriod.start}
              onChange={(e) => setPreviousPeriod({...previousPeriod, start: e.target.value})}
              style={{
                padding: '0.5rem',
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '6px',
                background: 'rgba(255,255,255,0.1)',
                color: 'white',
                fontSize: '0.75rem',
                width: '110px'
              }}
            />
            <span style={{color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem'}}>→</span>
            <input
              type="date"
              value={previousPeriod.end}
              onChange={(e) => setPreviousPeriod({...previousPeriod, end: e.target.value})}
              style={{
                padding: '0.5rem',
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '6px',
                background: 'rgba(255,255,255,0.1)',
                color: 'white',
                fontSize: '0.75rem',
                width: '110px'
              }}
            />
          </FilterGroup>

          {/* Botão Analisar */}
          

          {/* Status de Loading */}
          {loading && (
            <StatusIndicator>
              <LoadingSpinner />
              Atualizando...
            </StatusIndicator>
          )}
        </HeaderContent>
      </HeaderContainer>

      <MainContent>
        <div style={{padding: '2rem'}}>
          <PageTitle>
            Análise Comparativa de Performance
            <span style={{fontSize: '1rem', fontWeight: 'normal', color: '#718096', display: 'block'}}>
              Compare o desempenho entre dois períodos e analise a evolução dos vendedores
            </span>
          </PageTitle>

          {/* Sugestões rápidas */}
          <div style={{ 
            background: 'white', 
            padding: '1rem', 
            borderRadius: '8px', 
            marginBottom: '2rem',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{ fontSize: '0.875rem', color: '#718096', marginBottom: '0.5rem' }}>Períodos sugeridos:</div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {[
                { label: 'Últimos 7 dias', days: 7 },
                { label: 'Últimos 15 dias', days: 15 },
                { label: 'Últimos 30 dias', days: 30 }
              ].map(suggestion => (
                <button
                  key={suggestion.label}
                  onClick={() => {
                    const today = new Date();
                    const current = {
                      start: new Date(today.getTime() - (suggestion.days - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                      end: today.toISOString().split('T')[0]
                    };
                    const previous = {
                      start: new Date(today.getTime() - (suggestion.days * 2 - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                      end: new Date(today.getTime() - suggestion.days * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                    };
                    setCurrentPeriod(current);
                    setPreviousPeriod(previous);
                  }}
                  style={{
                    background: '#667eea',
                    color: 'white',
                    border: 'none',
                    padding: '0.5rem 1rem',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    cursor: 'pointer'
                  }}
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <ErrorContainer>
              <AlertTriangle size={20} />
              Erro ao carregar análise: {error}
            </ErrorContainer>
          )}

          {analysisData && (
            <>
              {/* Insights Automáticos */}
              {analysisData.insights && analysisData.insights.length > 0 && (
                <ChartCard style={{marginBottom: '2rem'}}>
                  <ChartTitle>
                    <Star size={20} style={{ display: 'inline', marginRight: '0.5rem', color: '#ffd700' }} />
                    Principais Insights
                  </ChartTitle>
                  <div style={{ display: 'grid', gap: '0.75rem', padding: '1rem' }}>
                    {analysisData.insights.map((insight, index) => (
                      <div key={index} style={{
                        padding: '0.75rem',
                        borderRadius: '8px',
                        background: insight.type === 'positive' ? '#f0fff4' : insight.type === 'negative' ? '#fed7d7' : '#f7fafc',
                        border: `1px solid ${insight.type === 'positive' ? '#9ae6b4' : insight.type === 'negative' ? '#feb2b2' : '#e2e8f0'}`,
                        color: insight.type === 'positive' ? '#22543d' : insight.type === 'negative' ? '#c53030' : '#2d3748'
                      }}>
                        {insight.message}
                      </div>
                    ))}
                  </div>
                </ChartCard>
              )}

              {/* Métricas Comparativas */}
              <MetricsGrid>
                <CustomMetricCard
                  title="Vendas Realizadas"
                  currentValue={analysisData.metrics.current.totalSales}
                  previousValue={analysisData.metrics.previous.totalSales}
                  change={analysisData.metrics.changes.salesChange}
                  icon={TrendingUp}
                />
                
                <CustomMetricCard
                  title="Receita Total"
                  currentValue={analysisData.metrics.current.totalRevenue}
                  previousValue={analysisData.metrics.previous.totalRevenue}
                  change={analysisData.metrics.changes.revenueChange}
                  icon={Award}
                  format="currency"
                />
                
                <CustomMetricCard
                  title="Total de PAX"
                  currentValue={analysisData.metrics.current.totalPax}
                  previousValue={analysisData.metrics.previous.totalPax}
                  change={analysisData.metrics.changes.paxChange}
                  icon={Users}
                />
                
                <CustomMetricCard
                  title="Fotos Vendidas"
                  currentValue={analysisData.metrics.current.totalPhotos}
                  previousValue={analysisData.metrics.previous.totalPhotos}
                  change={analysisData.metrics.changes.photosChange}
                  icon={Camera}
                />
                
                <CustomMetricCard
                  title="Taxa de Conversão"
                  currentValue={analysisData.metrics.current.conversionRate}
                  previousValue={analysisData.metrics.previous.conversionRate}
                  change={analysisData.metrics.changes.conversionChange}
                  icon={Target}
                  format="percentage"
                />
                
                <CustomMetricCard
                  title="Ticket Médio"
                  currentValue={analysisData.metrics.current.avgTicket}
                  previousValue={analysisData.metrics.previous.avgTicket}
                  change={analysisData.metrics.changes.avgTicketChange}
                  icon={TrendingUp}
                  format="currency"
                />
              </MetricsGrid>

              {/* Resumo da Análise */}
              <ChartCard style={{marginBottom: '2rem'}}>
                <ChartTitle>Resumo da Análise de Vendedores</ChartTitle>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', padding: '1rem' }}>
                  <div style={{ textAlign: 'center', padding: '1rem', background: '#f7fafc', borderRadius: '8px' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2d3748' }}>
                      {analysisData.summary.totalSellersAnalyzed}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#718096' }}>Total Analisados</div>
                  </div>
                  
                  <div style={{ textAlign: 'center', padding: '1rem', background: '#f0fff4', borderRadius: '8px' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#38a169' }}>
                      {analysisData.summary.improvingSellers}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#22543d' }}>Melhorando</div>
                  </div>
                  
                  <div style={{ textAlign: 'center', padding: '1rem', background: '#fed7d7', borderRadius: '8px' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#e53e3e' }}>
                      {analysisData.summary.declinningSellers}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#c53030' }}>Em Declínio</div>
                  </div>
                  
                  <div style={{ textAlign: 'center', padding: '1rem', background: '#e6fffa', borderRadius: '8px' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#319795' }}>
                      {analysisData.summary.newSellers}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#234e52' }}>Novos</div>
                  </div>
                  
                  <div style={{ textAlign: 'center', padding: '1rem', background: '#fef5e7', borderRadius: '8px' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#ed8936' }}>
                      {analysisData.summary.inactiveSellers}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#7c2d12' }}>Inativos</div>
                  </div>
                </div>
              </ChartCard>

              {/* Análise Individual dos Vendedores */}
              <ChartCard style={{marginBottom: '2rem'}}>
                <ChartTitle>Performance Individual dos Vendedores</ChartTitle>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1rem', padding: '1rem' }}>
                  {analysisData.sellers.slice(0, 12).map((seller, index) => (
                    <SellerAnalysisCard 
                      key={seller.photographerId} 
                      seller={seller} 
                      rank={index + 1}
                    />
                  ))}
                </div>
                
                {analysisData.sellers.length > 12 && (
                  <div style={{ textAlign: 'center', marginTop: '1rem', color: '#718096', fontSize: '0.875rem' }}>
                    Mostrando apenas os primeiros 12 vendedores. Total: {analysisData.sellers.length}
                  </div>
                )}
              </ChartCard>

              {/* Gráfico de Comparação de Top Performers */}
              <ChartCard>
                <ChartTitle>Comparação de Performance - Top 10 Vendedores</ChartTitle>
                
                <ResponsiveContainer width="100%" height={400}>
                  <ComposedChart
                    data={analysisData.sellers.slice(0, 10).map(seller => ({
                      name: seller.sellerName.length > 12 ? seller.sellerName.substring(0, 9) + '...' : seller.sellerName,
                      atual: seller.current.totalRevenue,
                      anterior: seller.previous.totalRevenue,
                      vendas_atual: seller.current.totalSales,
                      vendas_anterior: seller.previous.totalSales
                    }))}
                    margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="name" 
                      stroke="#718096"
                      tick={{ fontSize: 11 }}
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis yAxisId="revenue" orientation="left" stroke="#718096" />
                    <YAxis yAxisId="sales" orientation="right" stroke="#718096" />
                    <Tooltip 
                      contentStyle={{ 
                        background: 'white', 
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px'
                      }}
                      formatter={(value, name) => [
                        name.includes('vendas') ? value : `R$ ${value.toLocaleString('pt-BR', {minimumFractionDigits: 2})}`,
                        name === 'atual' ? 'Receita Atual' : 
                        name === 'anterior' ? 'Receita Anterior' :
                        name === 'vendas_atual' ? 'Vendas Atuais' : 'Vendas Anteriores'
                      ]}
                    />
                    <Bar yAxisId="revenue" dataKey="atual" fill="#667eea" name="atual" />
                    <Bar yAxisId="revenue" dataKey="anterior" fill="#a0aec0" name="anterior" />
                    <Line yAxisId="sales" type="monotone" dataKey="vendas_atual" stroke="#38a169" strokeWidth={3} name="vendas_atual" />
                    <Line yAxisId="sales" type="monotone" dataKey="vendas_anterior" stroke="#e53e3e" strokeWidth={3} name="vendas_anterior" />
                  </ComposedChart>
                </ResponsiveContainer>
              </ChartCard>
            </>
          )}
        </div>
      </MainContent>
    </Container>
  );
};

export default AnalysisPage;