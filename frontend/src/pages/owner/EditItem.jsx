import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router-dom";
import Loading from "../../components/Loading";
import Notice from "../../components/Notice";
import ItemForm from "../../components/owner/ItemForm";
import Title from "../../components/owner/Title";
import { useFetch } from "../../hooks/useFetch";
import api from "../../services/api";

const EditItem = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, loading } = useFetch(`/api/items/${id}`);
  const backToItems = () => navigate("/owner/manage-items");

  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="My items" onAction={backToItems} />;

  const save = async (formData) => {
    const response = await api.put(`/api/owner/items/${id}`, formData);
    toast.success(response.data.message);
    backToItems();
  };
  return (
    <div className="px-4 py-10 md:px-10">
      <Title title="Edit Item" subTitle="Price changes apply to new bookings only." />
      <ItemForm key={id} item={data.item} submitLabel="Save Changes" onSave={save} />
    </div>
  );
};

export default EditItem;
