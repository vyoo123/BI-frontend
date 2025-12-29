import styled, { keyframes } from 'styled-components';



// Animações
const spin = keyframes`
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
`;

const slideIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

// CONTAINER PRINCIPAL - ATUALIZADO PARA LAYOUT VERTICAL
export const Container = styled.div`
  display: flex;
  flex-direction: column; /* Mudado de row para column */
  min-height: 100vh;
  background-color: #f8f9fa;
`;

// MAIN CONTENT - ATUALIZADO 
export const MainContent = styled.div`
  flex: 1;
  background-color: #f8f9fa;
  min-height: calc(100vh - 80px); /* Considera altura do header */
  overflow-x: auto;
`;

// COMPONENTES DE LOADING
export const LoadingSpinner = styled.div`
  border: 2px solid rgba(102, 126, 234, 0.3);
  border-left: 2px solid #667eea;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  animation: ${spin} 1s linear infinite;
  display: inline-block;
`;

export const LoadingContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  color: #718096;
  gap: 0.5rem;
  font-size: 0.9rem;
`;

export const ErrorContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem;
  background: #fed7d7;
  color: #c53030;
  border-radius: 8px;
  border: 1px solid #feb2b2;
  margin: 1rem 0;
`;

// HEADER E NAVEGAÇÃO
export const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  flex-wrap: wrap;
  gap: 1rem;
`;

export const PageTitle = styled.h1`
  color: #2d3748;
  margin: 0;
  font-size: 2rem;
  font-weight: 700;

  @media (max-width: 768px) {
    font-size: 1.5rem;
  }
`;

// GRID DE MÉTRICAS
export const MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
`;

export const MetricCard = styled.div`
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  border: 1px solid #e2e8f0;
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
  }
`;

export const MetricHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
`;

export const MetricValue = styled.div`
  font-size: 2rem;
  font-weight: 700;
  color: #2d3748;
  margin-bottom: 0.5rem;
  line-height: 1.2;

  @media (max-width: 768px) {
    font-size: 1.5rem;
  }
`;

export const MetricLabel = styled.div`
  font-size: 0.9rem;
  color: #718096;
  margin-bottom: 0.5rem;
  font-weight: 500;
`;

export const MetricChange = styled.div`
  font-size: 0.8rem;
  color: ${props => props.positive ? '#38a169' : '#e53e3e'};
  font-weight: 500;
`;

export const MetricIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: ${props => props.bgColor || '#667eea'};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

// GRID DE GRÁFICOS
export const ChartsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
  justify-content: start;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
`;

export const ChartCard = styled.div`
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  border: 1px solid #e2e8f0;
`;

export const ChartCardVendedor = styled.div`
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  border: 1px solid #e2e8f0;

  @media (max-width: 1024px) {
    grid-column: 1 / -1 !important;
    width: 100%;
    margin: 0 auto;
  }

  @media (max-width: 768px) {
    padding: 1rem;
    width: 100%;
    
    /* Forçar centralização */
    & > div {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      gap: 1rem !important;
    }
  }
`;


export const ChartTitle = styled.h3`
  color: #2d3748;
  margin: 0 0 1rem 0;
  font-size: 1.1rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

// RANKING
export const RankingGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 2rem;
  justify-content: center;
  align-items: stretch;

  @media (max-width: 768px) {
    gap: 1rem;
  }
`;

export const CenterOnSmall = styled.div`
  width: 100%;
  @media (max-width: 1400px) {
    max-width: 1100px;
    margin-left: auto;
    margin-right: auto;
  }
`;

export const RankingItem = styled.div`
  display: flex;
  align-items: center;
  padding: 0.75rem 0;
  border-bottom: 1px solid #e2e8f0;
  
  &:last-child {
    border-bottom: none;
  }
`;

export const RankingPosition = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${props => {
    if (props.position === 1) return 'linear-gradient(135deg, #ffd700 0%, #ffed4e 100%)';
    if (props.position === 2) return 'linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%)';
    if (props.position === 3) return 'linear-gradient(135deg, #cd7f32 0%, #daa520 100%)';
    return 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e0 100%)';
  }};
  color: ${props => props.position <= 3 ? 'white' : '#4a5568'};
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 0.9rem;
  margin-right: 1rem;
  flex-shrink: 0;
`;

export const RankingInfo = styled.div`
  flex: 1;
`;

export const RankingName = styled.div`
  font-weight: 600;
  color: #2d3748;
  margin-bottom: 0.25rem;
`;

export const RankingValue = styled.div`
  font-size: 0.9rem;
  color: #718096;
`;
export const RankingCard = styled.div`
  background: ${props => props.highlighted ? '#f7fafc' : 'white'};
  padding: 1rem;
  border-radius: 10px;
  border: ${props => props.borderColor || '1px solid #e2e8f0'};
  box-shadow: ${props => props.highlighted ? '0 2px 8px rgba(0,0,0,0.06)' : '0 1px 3px rgba(0,0,0,0.03)'};
  transition: all 0.2s;
  cursor: pointer;
  position: relative;
  width: 100%;
  min-width: 280px;
  max-width: 350px;
  flex: 1 1 280px;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  }

  @media (max-width: 768px) {
    max-width: 100%;
  }
`;

// COMPONENTES DO HEADER (novos ou atualizados)
export const HeaderContainer = styled.div`
  width: 100%;
  margin: 0;
  padding: 1rem 2rem;
  background: #0092ff;
  color: #333;
  box-shadow: 0 2px 10px rgba(0,0,0,0.05);
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  min-height: 80px;
  box-sizing: border-box; 

  @media (max-width: 768px) {
    flex-direction: column;
    gap: 1rem;
    padding: 1rem;
    min-height: auto;
  }
`;

export const HeaderLogo = styled.div`
  font-size: 2rem;
  font-weight: bold;
  font-family: 'Inter', sans-serif;
  color: #00243f;
  margin-right: 1rem;
  flex-shrink: 0;

  @media (max-width: 768px) {
    margin-right: 0;
    font-size: 1.75rem;
  }
`;

export const HeaderContent = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
  font-weight: 500;
  white-space: nowrap;
  font-size: 0.9rem;
  color: #333;
  
  svg {
    flex-shrink: 0;
  }
`;

export const FilterGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
  background: rgba(255, 255, 255, 0.1);
  padding: 0.75rem 1rem;
  border-radius: 12px;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  transition: all 0.3s ease;
  min-width: fit-content;
  flex-shrink: 0;

  &:hover {
    background: rgba(255, 255, 255, 0.15);
    border-color: rgba(255, 255, 255, 0.3);
  }

  @media (max-width: 480px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
    width: 100%;
  }
`;

export const FilterLabel = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 500;
  white-space: nowrap;
  font-size: 0.9rem;
  background: rgba(255, 255, 255, 0.15);
  padding: 0.5rem 1rem;
  border-radius: 8px;
  
  svg {
    flex-shrink: 0;
  }
`;

export const MultiSelectContainer = styled.div`
  position: relative;
  display: inline-block;
  min-width: 200px;

  @media (max-width: 480px) {
    width: 100%;
  }
`;

export const MultiSelectTrigger = styled.button`
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  color: white;
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
  min-width: 200px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: all 0.2s ease;
  width: 100%;
  
  &:focus {
    outline: none;
    border-color: rgba(255, 255, 255, 0.5);
    background: rgba(255, 255, 255, 0.2);
  }

  &:hover {
    background: rgba(255, 255, 255, 0.2);
  }

  span {
    text-overflow: ellipsis;
    overflow: hidden;
    white-space: nowrap;
  }
`;

export const MultiSelectDropdown = styled.div`
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.15);
  z-index: 1001;
  max-height: 300px;
  overflow-y: auto;
  margin-top: 0.5rem;
  animation: ${slideIn} 0.2s ease-out;
`;

export const MultiSelectOption = styled.label`
  display: flex;
  align-items: center;
  padding: 0.75rem 1rem;
  cursor: pointer;
  color: #2d3748;
  gap: 0.5rem;
  transition: background-color 0.2s ease;
  
  &:hover {
    background: #f7fafc;
  }
  
  input {
    margin: 0;
    accent-color: #667eea;
  }

  span {
    flex: 1;
    text-overflow: ellipsis;
    overflow: hidden;
  }
`;

export const MultiSelectActions = styled.div`
  padding: 0.5rem 1rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  background: #f8f9fa;
  border-radius: 8px 8px 0 0;
`;

export const ActionButton = styled.button`
  background: none;
  border: none;
  color: #667eea;
  font-size: 0.875rem;
  cursor: pointer;
  font-weight: 500;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  transition: all 0.2s ease;
  
  &:hover {
    color: #764ba2;
    background: rgba(102, 126, 234, 0.1);
  }
`;

export const DateInput = styled.input`
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  color: white;
  padding: 0.5rem;
  font-size: 0.9rem;
  width: 140px;
  transition: all 0.2s ease;
  
  &:focus {
    outline: none;
    border-color: rgba(255, 255, 255, 0.5);
    background: rgba(255, 255, 255, 0.2);
  }

  &:hover {
    background: rgba(255, 255, 255, 0.2);
  }
  
  &::-webkit-calendar-picker-indicator {
    filter: invert(1);
    cursor: pointer;
  }

  @media (max-width: 480px) {
    width: 100%;
  }
`;

export const StatusIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.8);
  background: rgba(255, 255, 255, 0.1);
  padding: 0.5rem 1rem;
  border-radius: 20px;
  backdrop-filter: blur(10px);
`;

// COMPONENTES ANTIGOS QUE PODEM SER REMOVIDOS (mantidos para compatibilidade)
export const Sidebar = styled.div`
  /* Deprecated - use HeaderContainer instead */
  display: none;
`;

export const Logo = styled.div`
  /* Deprecated - use HeaderLogo instead */
  display: none;
`;

export const FilterSection = styled.div`
  /* Deprecated - filters are now in HeaderContent */
  display: none;
`;

export const FilterTitle = styled.div`
  /* Deprecated - use FilterLabel instead */
  display: none;
`;

export const SelectAllButton = styled.button`
  /* Deprecated - use ActionButton instead */
  display: none;
`;

export const CheckboxContainer = styled.div`
  /* Deprecated - use MultiSelectDropdown instead */
  display: none;
`;

export const CheckboxItem = styled.div`
  /* Deprecated - use MultiSelectOption instead */
  display: none;
`;

export const Checkbox = styled.input`
  /* Deprecated - checkbox is now inline in MultiSelectOption */
  display: none;
`;

export const CheckboxLabel = styled.label`
  /* Deprecated - use MultiSelectOption instead */
  display: none;
`;
// MODAL DE COMPARAÇÃO DE VENDEDOR
export const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  backdrop-filter: blur(4px);
`;

export const ModalContent = styled.div`
  background: white;
  border-radius: 16px;
  padding: 2rem;
  max-width: 600px;
  width: 90vw;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  position: relative;
  animation: ${slideIn} 0.3s ease-out;
`;

export const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #e2e8f0;
`;

export const ModalTitle = styled.h2`
  color: #2d3748;
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
`;

export const ModalSubtitle = styled.p`
  color: #718096;
  margin: 0.5rem 0 0 0;
  font-size: 0.9rem;
`;

export const CloseButton = styled.button`
  background: none;
  border: none;
  color: #718096;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 8px;
  transition: all 0.2s ease;
  
  &:hover {
    background: #f7fafc;
    color: #2d3748;
  }
`;

export const ComparisonGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
`;

export const ComparisonCard = styled.div`
  padding: 1rem;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  text-align: center;
`;

export const ComparisonLabel = styled.div`
  font-size: 0.875rem;
  color: #718096;
  margin-bottom: 0.5rem;
  font-weight: 500;
`;

export const ComparisonValue = styled.div`
  font-size: 1.5rem;
  font-weight: 700;
  color: #2d3748;
  margin-bottom: 0.25rem;
`;

export const ComparisonChange = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: ${props => {
    if (props.trend === 'up') return '#38a169';
    if (props.trend === 'down') return '#e53e3e';
    return '#718096';
  }};
  font-weight: 500;
`;

export const MetricComparisonRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  margin-bottom: 0.75rem;
  background: #f8f9fa;
`;

export const MetricInfo = styled.div`
  flex: 1;
`;

export const MetricName = styled.div`
  font-weight: 600;
  color: #2d3748;
  margin-bottom: 0.25rem;
`;

export const MetricValues = styled.div`
  font-size: 0.875rem;
  color: #718096;
`;

export const TrendIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 500;
  color: ${props => {
    if (props.trend === 'up') return '#38a169';
    if (props.trend === 'down') return '#e53e3e';
    return '#718096';
  }};
`;
