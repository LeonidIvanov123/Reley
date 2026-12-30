import { useParams } from 'react-router-dom';

function DialogPage() {
    const { dialogId } = useParams();

    return <h1>Reley — Диалог {dialogId}</h1>;
}

export default DialogPage;