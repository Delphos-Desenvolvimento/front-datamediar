import ConflictModal from '../shared/ConflictModal';

interface AddConflictModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConflictAdded?: () => void;
}

const AddConflictModal: React.FC<AddConflictModalProps> = ({ open, onOpenChange, onConflictAdded }) => {
  return (
    <ConflictModal
      open={open}
      onOpenChange={onOpenChange}
      onConflictAdded={onConflictAdded}
      mode="create"
    />
  );
};

export default AddConflictModal;
