
"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StaggerItem } from "@/components/motion/scroll-reveal";
import { PaginatedCollection } from "@/components/ui/paginated-collection";
import { useToast } from "@/components/ui/toast-provider";
import { byName, MATERIALS_PAGE_SIZE, searchSubjects, type FolderItem, type FolderOption, type SubjectItem } from "@/lib/subjects/workspace";
import { AddSubjectModal } from "./subjects-client";
import { SubjectFoldersOverview } from "./subject-folders-overview";
import { SubjectActions } from "./subject-actions";
import { SubjectCard } from "./workspace-cards";
import { CollectionEmpty, CollectionPanel, CollectionSearch, CollectionSelect, collectionGrid, toolbarClass, useCollection, useWorkspaceState, WorkspaceTabs } from "./workspace-controls";

const tabs = [{ id: "folders", label: "Folders" }, { id: "subjects", label: "Subjects" }] as const;
type LibraryTab = typeof tabs[number]["id"];

export function StudyLibrary({ subjects, folders, initialTab, ownerScope }: { subjects: SubjectItem[]; folders: FolderItem[]; initialTab?: LibraryTab; ownerScope: string }) {
  const [{ tab }, update] = useWorkspaceState<{ tab: LibraryTab }>(`library-tab:${ownerScope}`, { tab: initialTab ?? (folders.length ? "folders" : "subjects") }, initialTab ? { tab: initialTab } : undefined);
  const active = tab === "folders" ? "folders" : "subjects";
  return <>
    <WorkspaceTabs tabs={tabs} active={active} onChange={next => update({ tab: next })}/>
    <CollectionPanel id="folders" active={active === "folders"}><SubjectFoldersOverview folders={folders} ownerScope={ownerScope} /></CollectionPanel>
    <CollectionPanel id="subjects" active={active === "subjects"}><SubjectCollection subjects={subjects} folders={folders} ownerScope={ownerScope} /></CollectionPanel>
  </>;
}

export function SubjectCollection({ subjects, folders, folderId, ownerScope }: {
  subjects: SubjectItem[];
  folders: FolderOption[];
  folderId?: string | null;
  ownerScope: string;
}) {
  const inFolder = folderId !== undefined;
  const { state, change, clear, toolbar, pagination } = useCollection(inFolder ? `folder:${folderId ?? ownerScope + ":unfiled"}` : `library-subjects:${ownerScope}`);
  const [create, setCreate] = useState(false);
  const { toast } = useToast();
  const orderedFolders = [...folders].sort(byName);
  const selectedFolder = state.filter === "none" || folders.some(folder => folder.id === state.filter) ? state.filter : "all";
  const shown = searchSubjects(subjects, state.query, inFolder ? "all" : selectedFolder, state.sort === "desc");
  return <section className="space-y-4" aria-label="Subjects">
    {inFolder && <h2 className="text-xl font-bold text-foreground">Subjects</h2>}
    <div ref={toolbar} className={toolbarClass}>
      <CollectionSearch label="Search subjects" value={state.query} onChange={query => change({ query })} />
      {!inFolder && <CollectionSelect label="Filter subjects by folder" value={selectedFolder} onChange={filter => change({ filter })}>
        <option value="all">All Folders</option><option value="none">No folder</option>
        {orderedFolders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
      </CollectionSelect>}
      <CollectionSelect label="Sort subjects" value={state.sort} onChange={sort => change({ sort })}><option value="">Name A–Z</option><option value="desc">Name Z–A</option></CollectionSelect>
      <Button onClick={() => setCreate(true)}><Plus aria-hidden="true" className="size-4" />New Subject</Button>
    </div>
    <PaginatedCollection {...pagination} items={shown} pageSize={MATERIALS_PAGE_SIZE} itemLabel="subjects" navigationLabel="Subjects pagination">
        {items => !items.length ? <CollectionEmpty label="subjects" filtered={Boolean(state.query.trim()) || (!inFolder && selectedFolder !== "all")} onClear={clear} /> : <div className={collectionGrid.subjects}>{items.map((subject, index) => <StaggerItem key={subject.id} index={index} revealOnFocus preserveShownOnReconfigure className="relative focus-within:z-20 has-[[data-options-open]]:z-20">
          <SubjectCard subject={subject} folderName={folders.find(folder => folder.id === subject.subjectFolderId)?.name ?? "No folder"}
            options={<SubjectActions subject={subject} folders={orderedFolders} />} />
        </StaggerItem>)}</div>}
      </PaginatedCollection>
    {create && <AddSubjectModal subjectFolders={orderedFolders} subjectFolderId={folderId ?? (selectedFolder !== "all" && selectedFolder !== "none" ? selectedFolder : null)}
      onClose={() => setCreate(false)} onCreated={subject => toast({ kind: "success", title: "Subject created", message: subject.name })} />}
  </section>;
}
