import {useEffect,useMemo,useSyncExternalStore} from 'react';
import {createMobileStudyDraftController} from './mobileCaseStudyDraftController.js';

// Lives with the Case Studies page (loaded only when it opens), not in journalDataSafety.js, which the whole app loads.
export function useMobileCaseStudyDraftController({context,confirmedWorkspace,confirmedRevision,submitPatch,textToDoc}){
  const controller=useMemo(()=>createMobileStudyDraftController({context,workspace:confirmedWorkspace,revision:confirmedRevision,textToDoc,submit:submitPatch}),[context]);
  controller.updateTransport(submitPatch);
  const state=useSyncExternalStore(controller.subscribe,controller.getSnapshot);
  useEffect(()=>controller.receiveConfirmed(confirmedWorkspace,confirmedRevision),[controller,confirmedWorkspace,confirmedRevision]);
  useEffect(()=>{controller.attachView();return()=>controller.detachView();},[controller]);
  return {...controller,workspace:state.workspace};
}
