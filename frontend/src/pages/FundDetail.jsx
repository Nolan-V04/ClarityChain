import { useParams } from 'react-router-dom';
import { FundDetailView } from '../components/FundDetailView';

export const FundDetail = () => {
  const { fundId } = useParams();

  return <FundDetailView fundId={fundId} />;
};