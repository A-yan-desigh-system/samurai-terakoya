import ProjectForm from "./ProjectForm";

export default function NewProjectPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">案件登録</h1>
        <p className="mt-1 text-sm text-zinc-500">新築病院プロジェクトの基本情報を登録します。</p>
      </div>
      <ProjectForm />
    </div>
  );
}
