import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import ItemForm from "../../components/owner/ItemForm";
import Title from "../../components/owner/Title";
import api from "../../services/api";

const AddItem = () => {
  const navigate = useNavigate();
  const save = async (formData) => {
    const { data } = await api.post("/api/owner/add-item", formData);
    toast.success(data.message);
    navigate("/owner/manage-items");
  };
  return (
    <div className="max-w-5xl">
      <Title title="Add New Item" subTitle="Fill in the details to list your item for rent." />
      <ItemForm submitLabel="List Your Item" onSave={save} />
    </div>
  );
};

export default AddItem;
